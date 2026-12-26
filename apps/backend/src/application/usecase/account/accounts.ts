import { Provider } from '@cloop/shared';

import type { SettingsChange, SettingsRepository, UserSettings } from '../../../domain/account';
import {
  type AccountRepository,
  AccountAlreadyExistsError,
  type RefreshTokenRepository,
  type SocialAuthorization,
  type SocialIdentity,
} from '../../../domain/auth';
import { BusinessRuleError, ConflictError, NotFoundError, UnauthenticatedError } from '../../../domain/error';
import type { AccountCleanupQueue } from '../../port/account-cleanup';
import type { SocialAuthVerifier } from '../../port/auth';
import type { Logger } from '../../port/logger';
import type { TransactionRunner } from '../../port/transaction';

/** アカウント（利用設定・プロバイダー・退会）が使う部品。 */
export type AccountDeps = {
  accounts: AccountRepository;
  settings: SettingsRepository;
  refreshTokens: RefreshTokenRepository;
  transactions: TransactionRunner;
  verifier: SocialAuthVerifier;
  cleanupQueue: AccountCleanupQueue;
  now: () => Date;
  logger: Logger;
};

/** 退会済みのユーザーの JWT（最大 30 分残る）で呼ばれたら 401 にする（#28・#30）。 */
const userGone = () => new UnauthenticatedError('user_not_found');

/** 利用設定（#20）。 */
export async function getSettings(deps: Pick<AccountDeps, 'settings'>, userId: number): Promise<UserSettings> {
  const settings = await deps.settings.find(userId);
  if (settings === null) throw userGone();
  return settings;
}

/** 利用設定の保存（楽観排他ロック）。 */
export async function updateSettings(
  deps: Pick<AccountDeps, 'settings' | 'now'>,
  userId: number,
  change: SettingsChange,
  version: number,
): Promise<void> {
  try {
    await deps.settings.update(userId, change, version, deps.now());
  } catch (error) {
    if (error instanceof NotFoundError) throw userGone();
    throw error;
  }
}

/** プロバイダーの連携の状態（すべての種類。連携していない種類も含める）。 */
export type ProviderLinkState = { provider: Provider; linked: boolean; isCurrent: boolean; linkedAt: Date | null };

/**
 * プロバイダーの連携の状態（マイページ。#27・#28）。
 * ログイン中のプロバイダーは、最後にログイン・リフレッシュした有効な系列のもの。解除済みならログイン中としない。
 */
export async function listProviders(
  deps: Pick<AccountDeps, 'accounts' | 'refreshTokens' | 'now'>,
  userId: number,
): Promise<ProviderLinkState[]> {
  const [links, current] = await Promise.all([
    deps.accounts.listProviders(userId),
    deps.refreshTokens.findLatestActiveProvider(userId, deps.now()),
  ]);
  if (links.length === 0) throw userGone();
  return Provider.codes.map((provider) => {
    const link = links.find((l) => l.provider === provider);
    return {
      provider,
      linked: link !== undefined,
      isCurrent: link !== undefined && provider === current,
      linkedAt: link?.linkedAt ?? null,
    };
  });
}

/** 認証したプロバイダーのアカウントの持ち主に応じて、追加できるかを決める（#27）。 */
async function assertLinkable(deps: Pick<AccountDeps, 'accounts'>, userId: number, identity: SocialIdentity) {
  const owner = await deps.accounts.findUserIdByProvider(identity.provider, identity.providerUserId);
  if (owner === userId) return 'already_linked' as const;
  if (owner !== null) throw new ConflictError('provider_linked_to_another_user');
  const links = await deps.accounts.listProviders(userId);
  if (links.length === 0) throw userGone();
  if (links.some((l) => l.provider === identity.provider)) throw new ConflictError('provider_already_linked');
  return 'linkable' as const;
}

/**
 * プロバイダーの追加（#27）。追加するプロバイダーでの認証を再認証とみなす（#28）。
 * - ログイン中のアカウントに紐付き済み：何もせず成功
 * - 別のアカウントに紐付いている・同じ種類のプロバイダーがある：409
 */
export async function addProvider(
  deps: AccountDeps,
  userId: number,
  authorization: SocialAuthorization,
): Promise<ProviderLinkState> {
  const identity = await deps.verifier.verify(authorization);
  if ((await assertLinkable(deps, userId, identity)) === 'linkable') {
    try {
      await deps.accounts.link(userId, identity, deps.now());
      deps.logger.info('provider_linked', { user_id: userId, provider: identity.provider });
    } catch (error) {
      if (!(error instanceof AccountAlreadyExistsError)) throw error;
      // 同時に追加された：もう一度確かめ、どちらの制約に当たったかで返す
      if ((await assertLinkable(deps, userId, identity)) === 'linkable') throw error;
    }
  }
  const states = await listProviders(deps, userId);
  return states.find((state) => state.provider === identity.provider)!;
}

/**
 * プロバイダーの解除（#27・#28）。最後の 1 つは解除できない（409）。連携していなければ 404。
 * ログイン中のプロバイダーも解除できる（ログイン状態は続く。再認証は求めない）。
 */
export async function removeProvider(
  deps: Pick<AccountDeps, 'accounts' | 'transactions' | 'logger'>,
  userId: number,
  provider: Provider,
): Promise<void> {
  const result = await deps.transactions.run(() => deps.accounts.unlink(userId, provider));
  if (result === 'user_not_found') throw userGone();
  if (result === 'not_linked') throw new NotFoundError();
  if (result === 'last_provider') throw new ConflictError('last_provider');
  deps.logger.info('provider_unlinked', { user_id: userId, provider });
}

/**
 * 退会（#30）。ソーシャルログインで再認証し、DB のユーザーを物理削除する。
 * 画像・キャッシュの削除は、非同期の後片付けに任せる（完了は待たない）。
 * - 後片付けのメッセージを先に送る。送れなければ（503）何も消さず、再試行してもらう
 *   （DB を消した後に送れないと、画像を消す手段がなくなるため）。後片付けは、ユーザーが消えるまで待ってから消す
 * - 再認証したプロバイダーのアカウントが、このアカウントのものでなければ 400（invalid_authorization）
 */
export async function deleteAccount(
  deps: AccountDeps,
  userId: number,
  authorization: SocialAuthorization,
  requestId?: string,
): Promise<void> {
  if (!(await deps.accounts.exists(userId))) throw userGone();
  const identity = await deps.verifier.verify(authorization);
  const owner = await deps.accounts.findUserIdByProvider(identity.provider, identity.providerUserId);
  if (owner !== userId) throw new BusinessRuleError('invalid_authorization');

  await deps.cleanupQueue.sendAccountCleanup({ kind: 'account_cleanup', userId, requestId });
  await deps.accounts.delete(userId);
  deps.logger.info('account_deleted', { user_id: userId, provider: identity.provider });
}
