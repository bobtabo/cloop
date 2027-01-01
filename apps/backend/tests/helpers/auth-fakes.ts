/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Cache } from '../../src/support/cache/cache';
import type { UserCacheCleaner } from '../../src/support/cache/user-cache-cleaner';
import type { AuthorizationServer } from '../../src/domain/user/gateway/authorization-server';
import type { SocialAuthVerifier } from '../../src/domain/user/gateway/social-auth-verifier';
import type { TransactionRunner } from '../../src/support/database/transaction-runner';
import { BusinessRuleError } from '../../src/errors/business-rule-error';
import { ConflictError } from '../../src/errors/conflict-error';
import { ExternalServiceError } from '../../src/errors/external-service-error';
import { NotFoundError } from '../../src/errors/not-found-error';
import { AccountAlreadyExistsError } from '../../src/domain/user/account-already-exists-error';
import { USER_KEY_PURPOSES } from '../../src/support/cache/keys';
import type { UserCondition } from '../../src/domain/user/condition/user-condition';
import type { UserProviderCondition } from '../../src/domain/user/condition/user-provider-condition';
import type { UserSettingCondition } from '../../src/domain/user/condition/user-setting-condition';
import { User } from '../../src/domain/user/entity/user';
import { UserProvider } from '../../src/domain/user/entity/user-provider';
import { UserSetting } from '../../src/domain/user/entity/user-setting';
import type { UserProviderRepository } from '../../src/domain/user/repository/user-provider-repository';
import type { UserRepository } from '../../src/domain/user/repository/user-repository';
import type { UserSettingRepository } from '../../src/domain/user/repository/user-setting-repository';
import type { SocialAuthorization } from '../../src/domain/user/valueobject/social-authorization';
import { MemoryJobQueue } from './fakes';

/**
 * メモリーのユーザー・連携・利用設定のクラスです（テスト用）。
 * DB の ON DELETE CASCADE に合わせ、ユーザーを消したら関連する行も消します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryUserStore {
  readonly users = new Map<number, User>();
  readonly providers: UserProvider[] = [];
  readonly settings = new Map<number, UserSetting>();
  private nextUserId = 1;
  private nextProviderId = 1;

  /**
   * ユーザーを ID を振って保存します。
   *
   * @param user - ユーザー
   * @returns ID を振ったユーザー
   */
  createUser(user: User): User {
    const created = new User({ ...user, id: this.nextUserId++ });
    this.users.set(created.requiredId, created);
    return created;
  }

  /**
   * 連携を ID を振って保存します。
   *
   * @param provider - 連携
   * @returns ID を振った連携
   */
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

  /**
   * ユーザーと、関連する行を消します。
   *
   * @param id - ユーザー ID
   */
  deleteUser(id: number): void {
    this.users.delete(id);
    this.settings.delete(id);
    for (let i = this.providers.length - 1; i >= 0; i--)
      if (this.providers[i]!.userId === id) this.providers.splice(i, 1);
  }
}

/**
 * 値を複製します（呼ぶ側の変更が保存した値に及ばないようにします）。
 *
 * @param value - 複製する値
 * @returns 複製した値
 */
const copy = <T extends object>(value: T): T =>
  Object.assign(Object.create(Object.getPrototypeOf(value) as object), value) as T;

/**
 * Condition の指定した項目（null 以外）がすべて等しいかを判定します（DB のリポジトリと同じ絞り方）。
 *
 * @param row - 行
 * @param condition - 検索条件
 * @returns すべて等しければ true
 */
function matches(row: object, condition: object): boolean {
  return Object.entries(condition).every(([field, value]) => {
    if (value === null) return true;
    // 複数のユーザー ID のどれか
    if (field === 'userIds') return (value as number[]).includes((row as { userId: number }).userId);
    const actual = (row as Record<string, unknown>)[field];
    return value instanceof Date && actual instanceof Date ? value.getTime() === actual.getTime() : actual === value;
  });
}

/**
 * メモリーのユーザーの Repository クラスです（テスト用）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryUserRepository implements UserRepository {
  /**
   * コンストラクタです。
   *
   * @param store - メモリーの保存先
   */
  constructor(private readonly store: MemoryUserStore) {}

  /**
   * {@inheritDoc UserRepository.findById}
   */
  findById(condition: UserCondition): Promise<User | null> {
    const user = [...this.store.users.values()].find((u) => matches(u, condition));
    return Promise.resolve(user ? copy(user) : null);
  }

  /**
   * {@inheritDoc UserRepository.lockById}
   */
  lockById(condition: UserCondition): Promise<User | null> {
    return this.findById(condition);
  }

  /**
   * 条件に合うユーザーを、登録の新しい順に返します（キーワードは ID と連携のメールアドレス）。
   *
   * @param condition - 検索条件
   * @returns ユーザーの一覧
   */
  private search(condition: UserCondition): User[] {
    const { keyword, limit: _limit, page: _page, ...columns } = condition;
    return [...this.store.users.values()]
      .filter((u) => matches(u, columns))
      .filter(
        (u) =>
          keyword === null ||
          keyword === '' ||
          String(u.requiredId) === keyword ||
          this.store.providers.some((p) => p.userId === u.requiredId && (p.email ?? '').includes(keyword)),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.requiredId - a.requiredId)
      .map(copy);
  }

  /**
   * {@inheritDoc UserRepository.findByCondition}
   */
  findByCondition(condition: UserCondition): Promise<User[]> {
    const rows = this.search(condition);
    if (condition.limit === null) return Promise.resolve(rows);
    const start = ((condition.page ?? 1) - 1) * condition.limit;
    return Promise.resolve(rows.slice(start, start + condition.limit));
  }

  /**
   * {@inheritDoc UserRepository.countByCondition}
   */
  countByCondition(condition: UserCondition): Promise<number> {
    return Promise.resolve(this.search(condition).length);
  }

  /**
   * {@inheritDoc UserRepository.create}
   */
  create(user: User): Promise<User> {
    return Promise.resolve(this.store.createUser(user));
  }

  /**
   * {@inheritDoc UserRepository.update}
   */
  update(user: User): Promise<void> {
    if (this.store.users.has(user.requiredId)) this.store.users.set(user.requiredId, copy(user));
    return Promise.resolve();
  }

  /**
   * {@inheritDoc UserRepository.delete}
   */
  delete(user: User): Promise<void> {
    this.store.deleteUser(user.requiredId);
    return Promise.resolve();
  }
}

/**
 * メモリーの認証プロバイダーの連携の Repository クラスです（テスト用）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryUserProviderRepository implements UserProviderRepository {
  /**
   * コンストラクタです。
   *
   * @param store - メモリーの保存先
   */
  constructor(private readonly store: MemoryUserStore) {}

  /**
   * {@inheritDoc UserProviderRepository.findById}
   */
  findById(condition: UserProviderCondition): Promise<UserProvider | null> {
    const found = this.store.providers.find((p) => matches(p, condition));
    return Promise.resolve(found ? copy(found) : null);
  }

  /**
   * {@inheritDoc UserProviderRepository.findByCondition}
   */
  findByCondition(condition: UserProviderCondition): Promise<UserProvider[]> {
    return Promise.resolve(this.store.providers.filter((p) => matches(p, condition)).map(copy));
  }

  /**
   * {@inheritDoc UserProviderRepository.create}
   */
  create(userProvider: UserProvider): Promise<UserProvider> {
    try {
      return Promise.resolve(this.store.createProvider(userProvider));
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  /**
   * {@inheritDoc UserProviderRepository.update}
   */
  update(userProvider: UserProvider): Promise<void> {
    const found = this.store.providers.find((p) => p.id === userProvider.id);
    if (found) Object.assign(found, userProvider);
    return Promise.resolve();
  }

  /**
   * {@inheritDoc UserProviderRepository.delete}
   */
  delete(userProvider: UserProvider): Promise<void> {
    const index = this.store.providers.findIndex((p) => p.id === userProvider.id);
    if (index >= 0) this.store.providers.splice(index, 1);
    return Promise.resolve();
  }
}

/**
 * メモリーの利用設定の Repository クラスです（テスト用）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryUserSettingRepository implements UserSettingRepository {
  /**
   * コンストラクタです。
   *
   * @param store - メモリーの保存先
   */
  constructor(private readonly store: MemoryUserStore) {}

  /**
   * {@inheritDoc UserSettingRepository.findById}
   */
  findById(condition: UserSettingCondition): Promise<UserSetting | null> {
    const setting = [...this.store.settings.values()].find((s) => matches(s, condition));
    return Promise.resolve(setting ? copy(setting) : null);
  }
  /**
   * {@inheritDoc UserSettingRepository.findByCondition}
   */
  findByCondition(condition: UserSettingCondition): Promise<UserSetting[]> {
    return Promise.resolve([...this.store.settings.values()].filter((s) => matches(s, condition)).map(copy));
  }

  /**
   * {@inheritDoc UserSettingRepository.create}
   */
  create(setting: UserSetting): Promise<void> {
    this.store.settings.set(setting.userId, copy(setting));
    return Promise.resolve();
  }

  /**
   * {@inheritDoc UserSettingRepository.update}
   */
  update(setting: UserSetting, version: number): Promise<void> {
    const current = this.store.settings.get(setting.userId);
    if (!current) return Promise.reject(new NotFoundError());
    if (current.version !== version) return Promise.reject(new ConflictError('version_conflict'));
    this.store.settings.set(setting.userId, new UserSetting({ ...setting, version: version + 1 }));
    return Promise.resolve();
  }
}

/**
 * メモリーのキャッシュクラスです（テスト用）。
 * 保持期間は、渡した時計で切れます。
 * 使えないときの確かめに、failure を入れると例外を投げます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryCache implements Cache, UserCacheCleaner {
  readonly entries = new Map<string, { value: string; expiresAt: number }>();
  failure: Error | null = null;

  /**
   * コンストラクタです。
   *
   * @param now - 現在の日時
   */
  constructor(private readonly now: () => Date = () => new Date()) {}

  /**
   * {@inheritDoc Cache.get}
   */
  get<T>(key: string): Promise<T | null> {
    if (this.failure) return Promise.reject(this.failure);
    const entry = this.entries.get(key);
    if (!entry || entry.expiresAt <= this.now().getTime()) return Promise.resolve(null);
    return Promise.resolve(JSON.parse(entry.value) as T);
  }

  /**
   * {@inheritDoc Cache.set}
   */
  set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    if (this.failure) return Promise.reject(this.failure);
    this.entries.set(key, { value: JSON.stringify(value), expiresAt: this.now().getTime() + ttlSeconds * 1000 });
    return Promise.resolve();
  }

  /**
   * {@inheritDoc Cache.replace}
   */
  async replace(key: string, value: unknown, ttlSeconds: number): Promise<boolean> {
    if ((await this.get(key)) === null) return false;
    await this.set(key, value, ttlSeconds);
    return true;
  }

  /**
   * {@inheritDoc Cache.compareAndReplace}
   */
  async compareAndReplace(key: string, expected: unknown, value: unknown, ttlSeconds: number): Promise<boolean> {
    const current = await this.get(key);
    if (current === null || JSON.stringify(current) !== JSON.stringify(expected)) return false;
    await this.set(key, value, ttlSeconds);
    return true;
  }

  /**
   * {@inheritDoc Cache.delete}
   */
  delete(...keys: string[]): Promise<void> {
    if (this.failure) return Promise.reject(this.failure);
    for (const key of keys) this.entries.delete(key);
    return Promise.resolve();
  }

  /**
   * {@inheritDoc UserCacheCleaner.deleteUserKeys}
   */
  deleteUserKeys(userId: number, purposes: readonly string[] = USER_KEY_PURPOSES) {
    if (this.failure) return Promise.reject(this.failure);
    const keys = [...this.entries.keys()].filter((key) => purposes.some((p) => key.startsWith(`${p}:${userId}:`)));
    for (const key of keys) this.entries.delete(key);
    return Promise.resolve(keys.length);
  }

  /**
   * 保持期間が切れていないキーを返します。
   *
   * @returns キーの一覧
   */
  liveKeys(): string[] {
    const now = this.now().getTime();
    return [...this.entries].filter(([, entry]) => entry.expiresAt > now).map(([key]) => key);
  }
}

/** そのまま実行するトランザクション（テスト用）。 */
export const immediateTransactions: TransactionRunner = { run: (fn) => fn() };

/**
 * 認可サーバーの偽物（テスト用）。
 * `jwt-{ユーザー ID}` を発行し、同じ形の JWT を検証する。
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
 * ソーシャルログインの偽物（テスト用）。
 * 認可コード `code-{ユーザー識別子}` を、そのプロバイダーのアカウントとして受け付ける。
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

/**
 * testApp の auth の偽物一式を作ります（store・sessionCache で中身を見ます）。
 * 時計はログイン状態の保持期間に使います。
 *
 * @param now - 現在の日時
 * @returns 認証の部品の偽物一式
 */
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
    jobQueue: new MemoryJobQueue(),
  };
}
