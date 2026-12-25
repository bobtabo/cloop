import type { Provider } from '@cloop/shared';

import type { AccessTokenIssuer, AccessTokenVerifier, SocialAuthVerifier } from '../application/port/auth';
import type { TransactionRunner } from '../application/port/transaction';
import {
  type AccountRepository,
  AccountAlreadyExistsError,
  type RefreshTokenRecord,
  type RefreshTokenRepository,
  type SocialAuthorization,
  type SocialIdentity,
} from '../domain/auth';
import { BusinessRuleError, UnauthenticatedError } from '../domain/error';
import { refreshTokenGenerator } from '../infrastructure/auth/refresh-token';

/** 連携（テスト用）。 */
export type MemoryProviderLink = SocialIdentity & { userId: number; lastLoginAt: Date | null };

/** メモリーのアカウント（テスト用）。 */
export class MemoryAccountRepository implements AccountRepository {
  readonly links: MemoryProviderLink[] = [];
  readonly settings = new Map<number, { temperatureTendency: string }>();
  private nextUserId = 1;

  findUserIdByProvider(provider: Provider, providerUserId: string): Promise<number | null> {
    const link = this.links.find((l) => l.provider === provider && l.providerUserId === providerUserId);
    return Promise.resolve(link?.userId ?? null);
  }

  register(identity: SocialIdentity, now: Date): Promise<number> {
    if (this.links.some((l) => l.provider === identity.provider && l.providerUserId === identity.providerUserId)) {
      return Promise.reject(new AccountAlreadyExistsError());
    }
    const userId = this.nextUserId++;
    this.links.push({ ...identity, userId, lastLoginAt: now });
    this.settings.set(userId, { temperatureTendency: 'normal' });
    return Promise.resolve(userId);
  }

  recordLogin(userId: number, identity: SocialIdentity, now: Date): Promise<void> {
    const link = this.links.find((l) => l.userId === userId && l.provider === identity.provider);
    if (link) Object.assign(link, { email: identity.email, avatarUrl: identity.avatarUrl, lastLoginAt: now });
    return Promise.resolve();
  }

  findAvatarUrl(userId: number, provider: Provider): Promise<string | null | undefined> {
    const link = this.links.find((l) => l.userId === userId && l.provider === provider);
    return Promise.resolve(link ? link.avatarUrl : undefined);
  }
}

/** メモリーのリフレッシュトークン（テスト用）。 */
export class MemoryRefreshTokenRepository implements RefreshTokenRepository {
  readonly rows: (RefreshTokenRecord & { tokenHash: string })[] = [];

  create(record: { userId: number; familyId: string; tokenHash: string; provider: Provider; expiresAt: Date }) {
    this.rows.push({ ...record, id: this.rows.length + 1, usedAt: null, revokedAt: null });
    return Promise.resolve();
  }

  findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const row = this.rows.find((r) => r.tokenHash === tokenHash);
    return Promise.resolve(row ? { ...row } : null);
  }

  lockFamily(userId: number, familyId: string): Promise<boolean> {
    const family = this.rows.filter((r) => r.userId === userId && r.familyId === familyId);
    return Promise.resolve(family.length > 0 && family.every((r) => r.revokedAt === null));
  }

  markUsed(id: number, now: Date): Promise<boolean> {
    const row = this.rows.find((r) => r.id === id && r.usedAt === null);
    if (row) row.usedAt = now;
    return Promise.resolve(row !== undefined);
  }

  revokeFamily(userId: number, familyId: string, now: Date): Promise<void> {
    for (const row of this.rows) {
      if (row.userId === userId && row.familyId === familyId && row.revokedAt === null) row.revokedAt = now;
    }
    return Promise.resolve();
  }

  findLatestActiveProvider(userId: number, now: Date): Promise<Provider | null> {
    const active = this.rows.filter(
      (r) => r.userId === userId && r.revokedAt === null && r.expiresAt.getTime() > now.getTime(),
    );
    return Promise.resolve(active.at(-1)?.provider ?? null);
  }
}

/** そのまま実行するトランザクション（テスト用）。 */
export const immediateTransactions: TransactionRunner = { run: (fn) => fn() };

/**
 * 認可サーバーの偽物（テスト用）。`jwt-{ユーザー ID}` を発行し、同じ形の JWT を有効とみなす。
 * 認可サーバーと同じく、同じユーザーには同じ JWT を返す（#26）。
 */
export const fakeAuthServer: AccessTokenIssuer & AccessTokenVerifier = {
  issue: (userId) => Promise.resolve(`jwt-${userId}`),
  verify: (token) => {
    const match = /^jwt-([1-9][0-9]*)$/.exec(token);
    if (!match) return Promise.reject(new UnauthenticatedError('invalid_access_token'));
    return Promise.resolve({ userId: Number(match[1]), expiresAt: Math.floor(Date.now() / 1000) + 1800 });
  },
};

/**
 * ソーシャルログインの偽物（テスト用）。認可コード `code-{ユーザー識別子}` を、そのプロバイダーのアカウントとして受け付ける。
 * `bad-code` は検証の失敗（invalid_authorization）。
 */
export const fakeSocialAuthVerifier: SocialAuthVerifier = {
  verify: (authorization: SocialAuthorization) => {
    const match = /^code-(.+)$/.exec(authorization.code);
    if (!match) return Promise.reject(new BusinessRuleError('invalid_authorization'));
    return Promise.resolve({
      provider: authorization.provider,
      providerUserId: match[1]!,
      email: `${match[1]}@example.test`,
      avatarUrl: authorization.provider === 'amazon' ? null : `https://avatar.example.test/${match[1]}.png`,
    });
  },
};

/** testApp の auth の偽物一式。 */
export function fakeAuthDeps() {
  return {
    verifier: fakeSocialAuthVerifier,
    issuer: fakeAuthServer,
    tokens: refreshTokenGenerator,
    accounts: new MemoryAccountRepository(),
    refreshTokens: new MemoryRefreshTokenRepository(),
    transactions: immediateTransactions,
  };
}
