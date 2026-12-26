import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { AccountAlreadyExistsError } from '../../domain/user/account-already-exists-error';
import { User } from '../../domain/user/entity/user';
import { UserProvider } from '../../domain/user/entity/user-provider';
import { UserSession } from '../../domain/user/entity/user-session';
import { UserSetting } from '../../domain/user/entity/user-setting';
import type { SocialIdentity } from '../../domain/user/valueobject/social-identity';
import { ConflictError, NotFoundError } from '../../domain/error';
import { connectTestDatabase, truncateAll } from '../../test/integration/helpers';
import { DrizzleTransactionRunner } from './database';
import { DrizzleUserProviderRepository } from './drizzle-user-provider-repository';
import { DrizzleUserRepository } from './drizzle-user-repository';
import { DrizzleUserSessionRepository } from './drizzle-user-session-repository';
import { DrizzleUserSettingRepository } from './drizzle-user-setting-repository';

const database = connectTestDatabase();
const transactions = new DrizzleTransactionRunner(database.db);
const users = new DrizzleUserRepository(transactions);
const userProviders = new DrizzleUserProviderRepository(transactions);
const userSettings = new DrizzleUserSettingRepository(transactions);
const userSessions = new DrizzleUserSessionRepository(transactions);

afterAll(() => database.close());
beforeEach(() => truncateAll(database.pool));

const now = new Date('2026-12-26T10:00:00+09:00');
const later = new Date('2026-12-27T10:00:00+09:00');

const identity = (overrides: Partial<SocialIdentity> = {}): SocialIdentity => ({
  provider: 'google',
  providerUserId: 'google-sub',
  email: 'u@example.test',
  avatarUrl: 'https://avatar.example.test/a.png',
  ...overrides,
});

const createUser = async () => (await users.create(User.create(now))).requiredId;

describe('ユーザーのリポジトリ（users）', () => {
  it('登録して ID を返し、ID で探す・ロックする・消す', async () => {
    const userId = await createUser();
    expect((await users.findById(userId))?.createdAt).toEqual(now);
    expect(await transactions.run(() => users.lockById(userId))).not.toBeNull();
    await users.delete(userId);
    expect(await users.findById(userId)).toBeNull();
    expect(await transactions.run(() => users.lockById(userId))).toBeNull();
  });

  it('ユーザーを消すと、連携・利用設定・ログイン状態も消える（ON DELETE CASCADE）', async () => {
    const userId = await createUser();
    await userProviders.create(UserProvider.create(userId, identity(), now, { login: true }));
    await userSettings.create(UserSetting.initial(userId, now));
    await userSessions.save(UserSession.create(userId, 'jwt', 'google', now));
    await users.delete(userId);
    expect(await userProviders.findByUserId(userId)).toEqual([]);
    expect(await userSettings.findByUserId(userId)).toBeNull();
    expect(await userSessions.findByTokenHash(UserSession.hashToken('jwt'))).toBeNull();
  });
});

describe('連携のリポジトリ（user_providers）', () => {
  it('登録して、プロバイダーとユーザー識別子の組・ユーザーで探し、ログインの記録を上書きする', async () => {
    const userId = await createUser();
    const created = await userProviders.create(UserProvider.create(userId, identity(), now, { login: true }));
    expect(created.id).not.toBeNull();
    const found = await userProviders.findByProviderUser('google', 'google-sub');
    expect(found).toMatchObject({ userId, email: 'u@example.test', lastLoginAt: now, createdAt: now });
    expect(await userProviders.findByProviderUser('line', 'google-sub')).toBeNull();

    found!.recordLogin(identity({ email: null, avatarUrl: null }), later);
    await userProviders.update(found!);
    expect(await userProviders.findByProviderUser('google', 'google-sub')).toMatchObject({
      email: null,
      avatarUrl: null,
      lastLoginAt: later,
    });

    await userProviders.create(
      UserProvider.create(userId, identity({ provider: 'line', providerUserId: 'line-1' }), later, { login: false }),
    );
    expect((await userProviders.findByUserId(userId)).map((p) => p.provider)).toEqual(['google', 'line']);
  });

  it('同じプロバイダーのアカウント・同じユーザーの同じ種類は AccountAlreadyExistsError', async () => {
    const first = await createUser();
    const second = await createUser();
    await userProviders.create(UserProvider.create(first, identity(), now, { login: true }));
    await expect(
      userProviders.create(UserProvider.create(second, identity(), now, { login: true })),
    ).rejects.toBeInstanceOf(AccountAlreadyExistsError);
    await expect(
      userProviders.create(UserProvider.create(first, identity({ providerUserId: 'other' }), now, { login: false })),
    ).rejects.toBeInstanceOf(AccountAlreadyExistsError);
  });

  it('消す', async () => {
    const userId = await createUser();
    const created = await userProviders.create(UserProvider.create(userId, identity(), now, { login: true }));
    await userProviders.delete(created.requiredId);
    expect(await userProviders.findByUserId(userId)).toEqual([]);
  });
});

describe('利用設定のリポジトリ（user_settings）', () => {
  it('初期値を登録し、楽観排他ロックで保存する', async () => {
    const userId = await createUser();
    await userSettings.create(UserSetting.initial(userId, now));
    const setting = await userSettings.findByUserId(userId);
    expect(setting).toMatchObject({ region: null, temperatureTendency: 'normal', lifestyle: null, version: 0 });

    setting!.change({ region: 'tokyo', temperatureTendency: 'cold_sensitive', lifestyle: 'desk_work' }, later);
    await userSettings.update(setting!, 0);
    expect(await userSettings.findByUserId(userId)).toMatchObject({ region: 'tokyo', version: 1 });
    await expect(userSettings.update(setting!, 0)).rejects.toBeInstanceOf(ConflictError);

    await users.delete(userId);
    await expect(userSettings.update(setting!, 1)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('ログイン状態のリポジトリ（user_sessions）', () => {
  it('JWT のハッシュで保存して探し、有効期限を更新し、消す', async () => {
    const userId = await createUser();
    const session = UserSession.create(userId, 'jwt-a', 'google', now);
    await userSessions.save(session);
    const found = await userSessions.findByTokenHash(UserSession.hashToken('jwt-a'));
    expect(found).toMatchObject({ userId, provider: 'google', expiresAt: session.expiresAt });

    found!.extend(new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000));
    await userSessions.update(found!);
    expect((await userSessions.findByTokenHash(found!.tokenHash))?.expiresAt).toEqual(found!.expiresAt);

    await userSessions.deleteByTokenHash(found!.tokenHash);
    expect(await userSessions.findByTokenHash(found!.tokenHash)).toBeNull();
  });

  it('同じ JWT のログインは 1 行にまとめ、プロバイダー・有効期限を上書きする', async () => {
    const userId = await createUser();
    await userSessions.save(UserSession.create(userId, 'jwt-a', 'google', now));
    await userSessions.save(UserSession.create(userId, 'jwt-a', 'line', later));
    const found = await userSessions.findByTokenHash(UserSession.hashToken('jwt-a'));
    expect(found).toMatchObject({ provider: 'line', createdAt: now, updatedAt: later });
    const [rows] = (await database.pool.query('SELECT COUNT(*) AS total FROM user_sessions')) as unknown as [
      { total: number }[],
    ];
    expect(Number(rows[0]!.total)).toBe(1);
  });
});
