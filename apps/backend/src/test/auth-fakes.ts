import type { AccountCleanupQueue } from '../domain/account/gateway/account-cleanup-queue';
import type { Cache } from '../support/cache/cache';
import type { UserCacheCleaner } from '../support/cache/user-cache-cleaner';
import type { AuthorizationServer } from '../domain/user/gateway/authorization-server';
import type { SocialAuthVerifier } from '../domain/user/gateway/social-auth-verifier';
import type { TransactionRunner } from '../support/database/transaction-runner';
import type { AccountCleanupMessage } from '../domain/account';
import { BusinessRuleError, ConflictError, ExternalServiceError, NotFoundError } from '../domain/error';
import { AccountAlreadyExistsError } from '../domain/user/account-already-exists-error';
import { USER_KEY_PURPOSES } from '../infrastructure/cache/keys';
import type { UserCondition } from '../domain/user/condition/user-condition';
import type { UserProviderCondition } from '../domain/user/condition/user-provider-condition';
import type { UserSettingCondition } from '../domain/user/condition/user-setting-condition';
import { User } from '../domain/user/entity/user';
import { UserProvider } from '../domain/user/entity/user-provider';
import { UserSetting } from '../domain/user/entity/user-setting';
import type { UserProviderRepository } from '../domain/user/repository/user-provider-repository';
import type { UserRepository } from '../domain/user/repository/user-repository';
import type { UserSettingRepository } from '../domain/user/repository/user-setting-repository';
import type { SocialAuthorization } from '../domain/user/valueobject/social-authorization';

/**
 * メモリーのユーザー・連携・利用設定（テスト用）。
 * DB の ON DELETE CASCADE に合わせ、ユーザーを消したら関連する行も消す。
 */
export class MemoryUserStore {
  readonly users = new Map<number, User>();
  readonly providers: UserProvider[] = [];
  readonly settings = new Map<number, UserSetting>();
  private nextUserId = 1;
  private nextProviderId = 1;

  createUser(user: User): User {
    const created = new User({ ...user, id: this.nextUserId++ });
    this.users.set(created.requiredId, created);
    return created;
  }

  createProvider(provider: UserProvider): UserProvider {
    const duplicated = this.providers.some(
      (p) =>
        (p.provider === provider.provider && p.providerUserId === provider.providerUserId) ||
        (p.userId === provider.userId && p.provider === provider.provider),
    );
    if (duplicated) throw new AccountAlreadyExistsError();
    const created = new UserProvider({ ...provider, id: this.nextProviderId++ });
    this.providers.push(created);
    return created;
  }

  deleteUser(id: number): void {
    this.users.delete(id);
    this.settings.delete(id);
    for (let i = this.providers.length - 1; i >= 0; i--)
      if (this.providers[i]!.userId === id) this.providers.splice(i, 1);
  }
}

const copy = <T extends object>(value: T): T =>
  Object.assign(Object.create(Object.getPrototypeOf(value) as object), value) as T;

/** Condition の指定した項目（null 以外）がすべて等しいか（DB のリポジトリと同じ絞り方）。 */
function matches(row: object, condition: object): boolean {
  return Object.entries(condition).every(([field, value]) => {
    if (value === null) return true;
    const actual = (row as Record<string, unknown>)[field];
    return value instanceof Date && actual instanceof Date ? value.getTime() === actual.getTime() : actual === value;
  });
}

export class MemoryUserRepository implements UserRepository {
  constructor(private readonly store: MemoryUserStore) {}

  findById(condition: UserCondition): Promise<User | null> {
    const user = [...this.store.users.values()].find((u) => matches(u, condition));
    return Promise.resolve(user ? copy(user) : null);
  }

  lockById(condition: UserCondition): Promise<User | null> {
    return this.findById(condition);
  }

  create(user: User): Promise<User> {
    return Promise.resolve(this.store.createUser(user));
  }

  delete(user: User): Promise<void> {
    this.store.deleteUser(user.requiredId);
    return Promise.resolve();
  }
}

export class MemoryUserProviderRepository implements UserProviderRepository {
  constructor(private readonly store: MemoryUserStore) {}

  findById(condition: UserProviderCondition): Promise<UserProvider | null> {
    const found = this.store.providers.find((p) => matches(p, condition));
    return Promise.resolve(found ? copy(found) : null);
  }

  findByCondition(condition: UserProviderCondition): Promise<UserProvider[]> {
    return Promise.resolve(this.store.providers.filter((p) => matches(p, condition)).map(copy));
  }

  create(userProvider: UserProvider): Promise<UserProvider> {
    try {
      return Promise.resolve(this.store.createProvider(userProvider));
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  update(userProvider: UserProvider): Promise<void> {
    const found = this.store.providers.find((p) => p.id === userProvider.id);
    if (found) Object.assign(found, userProvider);
    return Promise.resolve();
  }

  delete(userProvider: UserProvider): Promise<void> {
    const index = this.store.providers.findIndex((p) => p.id === userProvider.id);
    if (index >= 0) this.store.providers.splice(index, 1);
    return Promise.resolve();
  }
}

export class MemoryUserSettingRepository implements UserSettingRepository {
  constructor(private readonly store: MemoryUserStore) {}

  findById(condition: UserSettingCondition): Promise<UserSetting | null> {
    const setting = [...this.store.settings.values()].find((s) => matches(s, condition));
    return Promise.resolve(setting ? copy(setting) : null);
  }

  create(setting: UserSetting): Promise<void> {
    this.store.settings.set(setting.userId, copy(setting));
    return Promise.resolve();
  }

  update(setting: UserSetting, version: number): Promise<void> {
    const current = this.store.settings.get(setting.userId);
    if (!current) return Promise.reject(new NotFoundError());
    if (current.version !== version) return Promise.reject(new ConflictError('version_conflict'));
    this.store.settings.set(setting.userId, new UserSetting({ ...setting, version: version + 1 }));
    return Promise.resolve();
  }
}

/**
 * メモリーのキャッシュ（テスト用）。保持期間は、渡した時計で切れる。
 * 使えないときの確かめに、failure を入れると例外を投げる。
 */
export class MemoryCache implements Cache, UserCacheCleaner {
  readonly entries = new Map<string, { value: string; expiresAt: number }>();
  failure: Error | null = null;

  constructor(private readonly now: () => Date = () => new Date()) {}

  get<T>(key: string): Promise<T | null> {
    if (this.failure) return Promise.reject(this.failure);
    const entry = this.entries.get(key);
    if (!entry || entry.expiresAt <= this.now().getTime()) return Promise.resolve(null);
    return Promise.resolve(JSON.parse(entry.value) as T);
  }

  set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    if (this.failure) return Promise.reject(this.failure);
    this.entries.set(key, { value: JSON.stringify(value), expiresAt: this.now().getTime() + ttlSeconds * 1000 });
    return Promise.resolve();
  }

  async replace(key: string, value: unknown, ttlSeconds: number): Promise<boolean> {
    if ((await this.get(key)) === null) return false;
    await this.set(key, value, ttlSeconds);
    return true;
  }

  delete(...keys: string[]): Promise<void> {
    if (this.failure) return Promise.reject(this.failure);
    for (const key of keys) this.entries.delete(key);
    return Promise.resolve();
  }

  deleteUserKeys(userId: number, purposes: readonly string[] = USER_KEY_PURPOSES) {
    if (this.failure) return Promise.reject(this.failure);
    const keys = [...this.entries.keys()].filter((key) => purposes.some((p) => key.startsWith(`${p}:${userId}:`)));
    for (const key of keys) this.entries.delete(key);
    return Promise.resolve(keys.length);
  }

  /** 保持期間が切れていないキー。 */
  liveKeys(): string[] {
    const now = this.now().getTime();
    return [...this.entries].filter(([, entry]) => entry.expiresAt > now).map(([key]) => key);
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

/** そのまま実行するトランザクション（テスト用）。 */
export const immediateTransactions: TransactionRunner = { run: (fn) => fn() };

/**
 * 認可サーバーの偽物（テスト用）。`jwt-{ユーザー ID}` を発行し、同じ形の JWT を検証する。
 * 認可サーバーと同じく、同じユーザーには同じ JWT を返す。
 */
export const fakeAuthorizationServer: AuthorizationServer = {
  issue: (userId) => Promise.resolve(`jwt-${userId}`),
  verify: (token) => {
    const match = /^jwt-([1-9][0-9]*)$/.exec(token);
    if (!match) return Promise.reject(new ExternalServiceError('auth_server', { message: 'verify responded 401' }));
    return Promise.resolve({ memberId: match[1]! });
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

/** testApp の auth の偽物一式（store・sessionCache で中身を見る）。時計はログイン状態の保持期間に使う。 */
export function fakeAuthDeps(now: () => Date = () => new Date()) {
  const store = new MemoryUserStore();
  return {
    store,
    verifier: fakeSocialAuthVerifier,
    authorizationServer: fakeAuthorizationServer,
    users: new MemoryUserRepository(store),
    userProviders: new MemoryUserProviderRepository(store),
    userSettings: new MemoryUserSettingRepository(store),
    transactions: immediateTransactions,
    sessionCache: new MemoryCache(now),
    cleanupQueue: new MemoryAccountCleanupQueue(),
  };
}
