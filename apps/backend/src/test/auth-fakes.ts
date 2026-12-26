import type { Provider } from '@cloop/shared';

import type { AccountCleanupQueue } from '../application/port/account-cleanup';
import type {
  AccountCleanupMessage,
  ProviderLinkRecord,
  SettingsChange,
  SettingsRepository,
  UnlinkResult,
  UserSettings,
} from '../domain/account';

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
import { BusinessRuleError, ConflictError, NotFoundError, UnauthenticatedError } from '../domain/error';
import { refreshTokenGenerator } from '../infrastructure/auth/refresh-token';

/** 連携（テスト用）。 */
export type MemoryProviderLink = SocialIdentity & { userId: number; lastLoginAt: Date | null; linkedAt: Date };

/** メモリーのアカウント（テスト用）。 */
export class MemoryAccountRepository implements AccountRepository {
  readonly links: MemoryProviderLink[] = [];
  readonly settings = new Map<number, UserSettings>();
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
    this.links.push({ ...identity, userId, lastLoginAt: now, linkedAt: now });
    this.settings.set(userId, { region: null, temperatureTendency: 'normal', lifestyle: null, version: 0 });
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

  exists(userId: number): Promise<boolean> {
    return Promise.resolve(this.settings.has(userId));
  }

  listProviders(userId: number): Promise<ProviderLinkRecord[]> {
    return Promise.resolve(
      this.links.filter((l) => l.userId === userId).map((l) => ({ provider: l.provider, linkedAt: l.linkedAt })),
    );
  }

  link(userId: number, identity: SocialIdentity, now: Date): Promise<void> {
    const duplicated = this.links.some(
      (l) =>
        (l.provider === identity.provider && l.providerUserId === identity.providerUserId) ||
        (l.userId === userId && l.provider === identity.provider),
    );
    if (duplicated) return Promise.reject(new AccountAlreadyExistsError());
    this.links.push({ ...identity, userId, lastLoginAt: null, linkedAt: now });
    return Promise.resolve();
  }

  unlink(userId: number, provider: Provider): Promise<UnlinkResult> {
    if (!this.settings.has(userId)) return Promise.resolve('user_not_found');
    const own = this.links.filter((l) => l.userId === userId);
    const target = own.find((l) => l.provider === provider);
    if (!target) return Promise.resolve('not_linked');
    if (own.length <= 1) return Promise.resolve('last_provider');
    this.links.splice(this.links.indexOf(target), 1);
    return Promise.resolve('unlinked');
  }

  delete(userId: number): Promise<void> {
    for (let i = this.links.length - 1; i >= 0; i--) if (this.links[i]!.userId === userId) this.links.splice(i, 1);
    this.settings.delete(userId);
    return Promise.resolve();
  }
}

/** メモリーの利用設定（アカウントの偽物と同じ値を使う。テスト用）。 */
export class MemorySettingsRepository implements SettingsRepository {
  constructor(private readonly accounts: MemoryAccountRepository) {}

  find(userId: number): Promise<UserSettings | null> {
    const settings = this.accounts.settings.get(userId);
    return Promise.resolve(settings ? { ...settings } : null);
  }

  update(userId: number, change: SettingsChange, version: number): Promise<void> {
    const current = this.accounts.settings.get(userId);
    if (!current) return Promise.reject(new NotFoundError());
    if (current.version !== version) return Promise.reject(new ConflictError('version_conflict'));
    this.accounts.settings.set(userId, { ...change, version: version + 1 });
    return Promise.resolve();
  }
}

/** 退会の後片付けのキュー（送ったメッセージを持つ。テスト用）。 */
export class MemoryAccountCleanupQueue implements AccountCleanupQueue {
  readonly messages: AccountCleanupMessage[] = [];
  failure: Error | null = null;

  sendAccountCleanup(message: AccountCleanupMessage): Promise<void> {
    if (this.failure) return Promise.reject(this.failure);
    this.messages.push(message);
    return Promise.resolve();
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
  const accounts = new MemoryAccountRepository();
  return {
    verifier: fakeSocialAuthVerifier,
    issuer: fakeAuthServer,
    tokens: refreshTokenGenerator,
    accounts,
    settings: new MemorySettingsRepository(accounts),
    refreshTokens: new MemoryRefreshTokenRepository(),
    transactions: immediateTransactions,
    cleanupQueue: new MemoryAccountCleanupQueue(),
  };
}
