/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { AccountAlreadyExistsError } from '../../../../src/domain/user/account-already-exists-error';
import { UserCondition } from '../../../../src/domain/user/condition/user-condition';
import { UserProviderCondition } from '../../../../src/domain/user/condition/user-provider-condition';
import { UserSettingCondition } from '../../../../src/domain/user/condition/user-setting-condition';
import { User } from '../../../../src/domain/user/entity/user';
import { UserProvider } from '../../../../src/domain/user/entity/user-provider';
import { UserSetting } from '../../../../src/domain/user/entity/user-setting';
import type { SocialIdentity } from '../../../../src/domain/user/valueobject/social-identity';
import { ConflictError } from '../../../../src/errors/conflict-error';
import { NotFoundError } from '../../../../src/errors/not-found-error';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleUserProviderRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-user-provider-repository';
import { DrizzleUserRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-user-repository';
import { DrizzleUserSettingRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-user-setting-repository';

const database = connectTestDatabase();
const transactions = new DrizzleTransactionRunner(database.db);
const users = new DrizzleUserRepository(transactions);
const userProviders = new DrizzleUserProviderRepository(transactions);
const userSettings = new DrizzleUserSettingRepository(transactions);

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
const deleteUser = (id: number) => users.delete(new User({ id, status: 'active', createdAt: now, updatedAt: now }));
const providersOf = (userId: number) => userProviders.findByCondition(new UserProviderCondition({ userId }));
const account = async (provider: 'google' | 'line', providerUserId: string) =>
  userProviders.findById(new UserProviderCondition({ provider, providerUserId }));
const settingOf = (userId: number) => userSettings.findById(new UserSettingCondition({ userId }));

describe('ユーザーのリポジトリ（users）', () => {
  it('登録して ID を返し、ID で探す・ロックする・消す', async () => {
    const userId = await createUser();
    const condition = new UserCondition({ id: userId });
    expect((await users.findById(condition))?.createdAt).toEqual(now);
    expect(await transactions.run(() => users.lockById(condition))).not.toBeNull();
    await deleteUser(userId);
    expect(await users.findById(condition)).toBeNull();
    expect(await transactions.run(() => users.lockById(condition))).toBeNull();
  });

  it('ユーザーを消すと、連携・利用設定も消える（ON DELETE CASCADE）', async () => {
    const userId = await createUser();
    await userProviders.create(UserProvider.create(userId, identity(), now, { login: true }));
    await userSettings.create(UserSetting.initial(userId, now));
    await deleteUser(userId);
    expect(await providersOf(userId)).toEqual([]);
    expect(await settingOf(userId)).toBeNull();
  });
});

describe('連携のリポジトリ（user_providers）', () => {
  it('登録して、プロバイダーとユーザー識別子の組・ユーザーで探し、ログインの記録を上書きする', async () => {
    const userId = await createUser();
    const created = await userProviders.create(UserProvider.create(userId, identity(), now, { login: true }));
    expect(created.id).not.toBeNull();
    const found = await account('google', 'google-sub');
    expect(found).toMatchObject({ userId, email: 'u@example.test', lastLoginAt: now, createdAt: now });
    expect(await account('line', 'google-sub')).toBeNull();

    found!.recordLogin(identity({ email: null, avatarUrl: null }), later);
    await userProviders.update(found!);
    expect(await account('google', 'google-sub')).toMatchObject({
      email: null,
      avatarUrl: null,
      lastLoginAt: later,
    });

    await userProviders.create(
      UserProvider.create(userId, identity({ provider: 'line', providerUserId: 'line-1' }), later, { login: false }),
    );
    expect((await providersOf(userId)).map((p) => p.provider)).toEqual(['google', 'line']);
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
    await userProviders.delete(created);
    expect(await providersOf(userId)).toEqual([]);
  });
});

describe('利用設定のリポジトリ（user_settings）', () => {
  it('初期値を登録し、楽観排他ロックで保存する', async () => {
    const userId = await createUser();
    await userSettings.create(UserSetting.initial(userId, now));
    const setting = await settingOf(userId);
    expect(setting).toMatchObject({ region: null, temperatureTendency: 'normal', lifestyle: null, version: 0 });

    setting!.change({ region: 'tokyo', temperatureTendency: 'cold_sensitive', lifestyle: 'desk_work' }, later);
    await userSettings.update(setting!, 0);
    expect(await settingOf(userId)).toMatchObject({ region: 'tokyo', version: 1 });
    await expect(userSettings.update(setting!, 0)).rejects.toBeInstanceOf(ConflictError);

    await deleteUser(userId);
    await expect(userSettings.update(setting!, 1)).rejects.toBeInstanceOf(NotFoundError);
  });
});
