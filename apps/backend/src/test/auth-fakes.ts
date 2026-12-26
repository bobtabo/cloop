import type { Provider } from '@cloop/shared';

import type { AccountCleanupQueue } from '../application/port/account-cleanup';
import type { AuthorizationServer, SocialAuthVerifier } from '../application/port/auth';
import type { TransactionRunner } from '../application/port/transaction';
import type { AccountCleanupMessage } from '../domain/account';
import { BusinessRuleError, ConflictError, ExternalServiceError, NotFoundError } from '../domain/error';
import { AccountAlreadyExistsError } from '../domain/user/account-already-exists-error';
import { User } from '../domain/user/entity/user';
import { UserProvider } from '../domain/user/entity/user-provider';
import { UserSession } from '../domain/user/entity/user-session';
import { UserSetting } from '../domain/user/entity/user-setting';
import type { UserProviderRepository } from '../domain/user/repository/user-provider-repository';
import type { UserRepository } from '../domain/user/repository/user-repository';
import type { UserSessionRepository } from '../domain/user/repository/user-session-repository';
import type { UserSettingRepository } from '../domain/user/repository/user-setting-repository';
import type { SocialAuthorization } from '../domain/user/valueobject/social-authorization';

/**
 * メモリーのユーザー・連携・利用設定・ログイン状態（テスト用）。
 * DB の ON DELETE CASCADE に合わせ、ユーザーを消したら関連する行も消す。
 */
export class MemoryUserStore {
  readonly users = new Map<number, User>();
  readonly providers: UserProvider[] = [];
  readonly settings = new Map<number, UserSetting>();
  readonly sessions: UserSession[] = [];
  private nextUserId = 1;
  private nextProviderId = 1;
  private nextSessionId = 1;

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

  saveSession(session: UserSession): void {
    const existing = this.sessions.find((s) => s.tokenHash === session.tokenHash);
    if (existing) {
      Object.assign(existing, {
        userId: session.userId,
        provider: session.provider,
        expiresAt: session.expiresAt,
        updatedAt: session.updatedAt,
      });
      return;
    }
    this.sessions.push(new UserSession({ ...session, id: this.nextSessionId++ }));
  }

  deleteUser(id: number): void {
    this.users.delete(id);
    this.settings.delete(id);
    for (const rows of [this.providers, this.sessions]) {
      for (let i = rows.length - 1; i >= 0; i--) if (rows[i]!.userId === id) rows.splice(i, 1);
    }
  }
}

const copy = <T extends object>(value: T): T =>
  Object.assign(Object.create(Object.getPrototypeOf(value) as object), value) as T;

export class MemoryUserRepository implements UserRepository {
  constructor(private readonly store: MemoryUserStore) {}

  findById(id: number): Promise<User | null> {
    const user = this.store.users.get(id);
    return Promise.resolve(user ? copy(user) : null);
  }

  lockById(id: number): Promise<User | null> {
    return this.findById(id);
  }

  create(user: User): Promise<User> {
    return Promise.resolve(this.store.createUser(user));
  }

  delete(id: number): Promise<void> {
    this.store.deleteUser(id);
    return Promise.resolve();
  }
}

export class MemoryUserProviderRepository implements UserProviderRepository {
  constructor(private readonly store: MemoryUserStore) {}

  findByProviderUser(provider: Provider, providerUserId: string): Promise<UserProvider | null> {
    const found = this.store.providers.find((p) => p.provider === provider && p.providerUserId === providerUserId);
    return Promise.resolve(found ? copy(found) : null);
  }

  findByUserId(userId: number): Promise<UserProvider[]> {
    return Promise.resolve(this.store.providers.filter((p) => p.userId === userId).map(copy));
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

  delete(id: number): Promise<void> {
    const index = this.store.providers.findIndex((p) => p.id === id);
    if (index >= 0) this.store.providers.splice(index, 1);
    return Promise.resolve();
  }
}

export class MemoryUserSettingRepository implements UserSettingRepository {
  constructor(private readonly store: MemoryUserStore) {}

  findByUserId(userId: number): Promise<UserSetting | null> {
    const setting = this.store.settings.get(userId);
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

export class MemoryUserSessionRepository implements UserSessionRepository {
  constructor(private readonly store: MemoryUserStore) {}

  findByTokenHash(tokenHash: string): Promise<UserSession | null> {
    const found = this.store.sessions.find((s) => s.tokenHash === tokenHash);
    return Promise.resolve(found ? copy(found) : null);
  }

  save(session: UserSession): Promise<void> {
    this.store.saveSession(session);
    return Promise.resolve();
  }

  update(session: UserSession): Promise<void> {
    const found = this.store.sessions.find((s) => s.tokenHash === session.tokenHash);
    if (found) Object.assign(found, { expiresAt: session.expiresAt, updatedAt: session.updatedAt });
    return Promise.resolve();
  }

  deleteByTokenHash(tokenHash: string): Promise<void> {
    const index = this.store.sessions.findIndex((s) => s.tokenHash === tokenHash);
    if (index >= 0) this.store.sessions.splice(index, 1);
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

/** testApp の auth の偽物一式（store で中身を見る）。 */
export function fakeAuthDeps() {
  const store = new MemoryUserStore();
  return {
    store,
    verifier: fakeSocialAuthVerifier,
    authorizationServer: fakeAuthorizationServer,
    users: new MemoryUserRepository(store),
    userProviders: new MemoryUserProviderRepository(store),
    userSettings: new MemoryUserSettingRepository(store),
    userSessions: new MemoryUserSessionRepository(store),
    transactions: immediateTransactions,
    cleanupQueue: new MemoryAccountCleanupQueue(),
  };
}

/** ユーザーを登録し、ログイン状態を作る（テスト用）。JWT は `jwt-{ユーザー ID}`。 */
export function seedUser(
  store: MemoryUserStore,
  options: { provider?: Provider; providerUserId?: string; now?: Date } = {},
): { userId: number; token: string } {
  const now = options.now ?? new Date();
  const provider = options.provider ?? 'google';
  const user = store.createUser(User.create(now));
  const userId = user.requiredId;
  store.createProvider(
    UserProvider.create(
      userId,
      {
        provider,
        providerUserId: options.providerUserId ?? `user-${userId}`,
        email: null,
        avatarUrl: provider === 'amazon' ? null : `https://avatar.example.test/user-${userId}.png`,
      },
      now,
      { login: true },
    ),
  );
  store.settings.set(userId, UserSetting.initial(userId, now));
  const token = `jwt-${userId}`;
  store.saveSession(UserSession.create(userId, token, provider, now));
  return { userId, token };
}
