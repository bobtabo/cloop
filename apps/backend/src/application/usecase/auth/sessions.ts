import type { Provider } from '@cloop/shared';

import {
  type AccountRepository,
  AccountAlreadyExistsError,
  REFRESH_TOKEN_REUSE_GRACE_SECONDS,
  type RefreshTokenRepository,
  refreshTokenExpiresAt,
  type SocialAuthorization,
  type SocialIdentity,
} from '../../../domain/auth';
import { UnauthenticatedError } from '../../../domain/error';
import type { AccessTokenIssuer, RefreshTokenGenerator, SocialAuthVerifier } from '../../port/auth';
import type { Logger } from '../../port/logger';
import type { TransactionRunner } from '../../port/transaction';

/** セッション（ログイン・リフレッシュ・ログアウト）が使う部品。 */
export type SessionDeps = {
  accounts: AccountRepository;
  refreshTokens: RefreshTokenRepository;
  transactions: TransactionRunner;
  issuer: AccessTokenIssuer;
  tokens: RefreshTokenGenerator;
  /** 系列の ID（UUID）の作り方。 */
  createId: () => string;
  now: () => Date;
  logger: Logger;
};

/** ログインが使う部品（認証結果の検証を足す）。 */
export type LoginDeps = SessionDeps & { verifier: SocialAuthVerifier };

/** クライアントに返すトークン。 */
export type SessionTokens = { accessToken: string; refreshToken: string };

/** 新しいリフレッシュトークンを発行する（系列は引き継ぐか、ログインなら新しく作る）。 */
async function issueRefreshToken(
  deps: SessionDeps,
  session: { userId: number; familyId: string; provider: Provider },
  now: Date,
): Promise<string> {
  const refreshToken = deps.tokens.generate();
  await deps.refreshTokens.create({
    ...session,
    tokenHash: deps.tokens.hash(refreshToken),
    expiresAt: refreshTokenExpiresAt(now),
  });
  return refreshToken;
}

/** アカウントを特定する。いなければ登録する（#27）。 */
async function findOrRegister(deps: SessionDeps, identity: SocialIdentity, now: Date) {
  const existing = await deps.accounts.findUserIdByProvider(identity.provider, identity.providerUserId);
  if (existing !== null) {
    await deps.accounts.recordLogin(existing, identity, now);
    return { userId: existing, isNewUser: false };
  }
  try {
    const userId = await deps.transactions.run(() => deps.accounts.register(identity, now));
    return { userId, isNewUser: true };
  } catch (error) {
    if (!(error instanceof AccountAlreadyExistsError)) throw error;
    // 同じプロバイダーのアカウントで同時に初回ログインした：作られた方のアカウントでログインする（#27）
    const created = await deps.accounts.findUserIdByProvider(identity.provider, identity.providerUserId);
    if (created === null) throw error;
    await deps.accounts.recordLogin(created, identity, now);
    return { userId: created, isNewUser: false };
  }
}

/**
 * ユーザー登録・ログイン（#25〜#28）。
 * 認証結果を検証してユーザーを特定（または登録）し、認可サーバーの JWT と、新しい系列のリフレッシュトークンを返す。
 */
export async function login(
  deps: LoginDeps,
  authorization: SocialAuthorization,
): Promise<SessionTokens & { userId: number; isNewUser: boolean }> {
  const identity = await deps.verifier.verify(authorization);
  const now = deps.now();
  const { userId, isNewUser } = await findOrRegister(deps, identity, now);
  const accessToken = await deps.issuer.issue(userId);
  const refreshToken = await issueRefreshToken(
    deps,
    { userId, familyId: deps.createId(), provider: identity.provider },
    now,
  );
  deps.logger.info('login', { user_id: userId, provider: identity.provider, is_new_user: isNewUser });
  return { accessToken, refreshToken, userId, isNewUser };
}

/**
 * JWT の取り直し（#28）。リフレッシュトークンを確かめ、新しいものに置き換える。
 * - 使用済みのトークンが、置き換えてから一定の時間を過ぎて使われたら、系列をすべて無効にする（再使用の検知）
 * - JWT の発行を先に依頼し、失敗したら（認可サーバーの障害）置き換えない。手元のトークンで再試行できるようにする
 */
export async function refreshSession(deps: SessionDeps, refreshToken: string): Promise<SessionTokens> {
  const record = await deps.refreshTokens.findByHash(deps.tokens.hash(refreshToken));
  if (record === null) throw new UnauthenticatedError('refresh_token_not_found');
  const now = deps.now();
  if (record.revokedAt !== null) throw new UnauthenticatedError('refresh_token_revoked');
  if (record.expiresAt.getTime() <= now.getTime()) throw new UnauthenticatedError('refresh_token_expired');

  const withinGrace = (usedAt: Date) => now.getTime() - usedAt.getTime() <= REFRESH_TOKEN_REUSE_GRACE_SECONDS * 1000;
  if (record.usedAt !== null && !withinGrace(record.usedAt)) {
    await deps.refreshTokens.revokeFamily(record.userId, record.familyId, now);
    deps.logger.warn('refresh_token_reused', { user_id: record.userId, family_id: record.familyId });
    throw new UnauthenticatedError('refresh_token_reused');
  }

  const accessToken = await deps.issuer.issue(record.userId);
  // 認可サーバーを待つ間に系列が無効にされていたら、新しいトークンを作らない（系列の行をロックして確かめる）
  const next = await deps.transactions.run(async () => {
    if (!(await deps.refreshTokens.lockFamily(record.userId, record.familyId))) {
      throw new UnauthenticatedError('refresh_token_revoked');
    }
    if (record.usedAt === null) {
      // 同時のリフレッシュで先を越されても、直後なので受け付ける（複数のタブ）
      await deps.refreshTokens.markUsed(record.id, now);
    }
    return issueRefreshToken(
      deps,
      { userId: record.userId, familyId: record.familyId, provider: record.provider },
      now,
    );
  });
  return { accessToken, refreshToken: next };
}

/**
 * ログアウト（#28）。その端末のリフレッシュトークンの系列を無効にする。JWT は失効させない（有効期限で切れる）。
 * トークンが無い・見つからない・ほかのユーザーのものでも成功とする（クライアントはトークンを捨てる）。
 */
export async function logout(
  deps: Pick<SessionDeps, 'refreshTokens' | 'tokens' | 'now'>,
  userId: number,
  refreshToken: string | null,
): Promise<void> {
  if (!refreshToken) return;
  const record = await deps.refreshTokens.findByHash(deps.tokens.hash(refreshToken));
  if (record === null || record.userId !== userId) return;
  await deps.refreshTokens.revokeFamily(record.userId, record.familyId, deps.now());
}

/**
 * ログイン中のユーザー（マイページ上部。#25・#28）。
 * ログイン中のプロバイダーは、最後にログイン・リフレッシュした有効な系列から決める。
 * アバターは、そのプロバイダーの連携のもの（解除済み・未設定・Amazon は null。ほかのプロバイダーのもので代用しない）。
 */
export async function getMe(
  deps: Pick<SessionDeps, 'accounts' | 'refreshTokens' | 'now'>,
  userId: number,
): Promise<{ loginProvider: Provider; avatarUrl: string | null }> {
  const provider = await deps.refreshTokens.findLatestActiveProvider(userId, deps.now());
  if (provider === null) throw new UnauthenticatedError('no_active_session');
  const avatarUrl = await deps.accounts.findAvatarUrl(userId, provider);
  return { loginProvider: provider, avatarUrl: avatarUrl ?? null };
}
