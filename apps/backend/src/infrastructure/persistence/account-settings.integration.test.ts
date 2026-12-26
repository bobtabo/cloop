import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { AccountAlreadyExistsError, type SocialIdentity } from '../../domain/auth';
import { ConflictError, NotFoundError } from '../../domain/error';
import { connectTestDatabase, truncateAll } from '../../test/integration/helpers';
import { items, refreshTokens, userProviders, users } from '../model/schema';
import { DrizzleAccountRepository } from './account-repository';
import { DrizzleTransactionRunner } from './database';
import { DrizzleSettingsRepository } from './settings-repository';

const database = connectTestDatabase();
const { db } = database;
const transactions = new DrizzleTransactionRunner(db);
const accounts = new DrizzleAccountRepository(transactions);
const settings = new DrizzleSettingsRepository(transactions);

afterAll(() => database.close());
beforeEach(() => truncateAll(database.pool));

const identity = (provider: SocialIdentity['provider'], sub: string): SocialIdentity => ({
  provider,
  providerUserId: sub,
  email: null,
  avatarUrl: null,
});
const now = new Date('2026-12-26T10:00:00+09:00');
const later = new Date('2026-12-27T10:00:00+09:00');

describe('利用設定のリポジトリ', () => {
  it('初期値を読み、楽観排他ロックで保存する', async () => {
    const userId = await transactions.run(() => accounts.register(identity('google', 'g1'), now));
    expect(await settings.find(userId)).toEqual({
      region: null,
      temperatureTendency: 'normal',
      lifestyle: null,
      version: 0,
    });
    await settings.update(
      userId,
      { region: 'osaka', temperatureTendency: 'heat_sensitive', lifestyle: 'home' },
      0,
      now,
    );
    expect(await settings.find(userId)).toEqual({
      region: 'osaka',
      temperatureTendency: 'heat_sensitive',
      lifestyle: 'home',
      version: 1,
    });
    await expect(
      settings.update(userId, { region: 'osaka', temperatureTendency: 'normal', lifestyle: null }, 0, now),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(
      settings.update(999, { region: 'osaka', temperatureTendency: 'normal', lifestyle: null }, 0, now),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(await settings.find(999)).toBeNull();
  });
});

describe('プロバイダーの追加・解除と退会', () => {
  it('追加した順に読み、同じ種類・別のアカウントのプロバイダーは一意の制約で拒む', async () => {
    const userId = await transactions.run(() => accounts.register(identity('google', 'g1'), now));
    const other = await transactions.run(() => accounts.register(identity('amazon', 'a1'), now));
    await accounts.link(userId, identity('line', 'l1'), later);
    expect(await accounts.listProviders(userId)).toEqual([
      { provider: 'google', linkedAt: now },
      { provider: 'line', linkedAt: later },
    ]);
    await expect(accounts.link(userId, identity('line', 'l2'), later)).rejects.toBeInstanceOf(
      AccountAlreadyExistsError,
    );
    await expect(accounts.link(userId, identity('amazon', 'a1'), later)).rejects.toBeInstanceOf(
      AccountAlreadyExistsError,
    );
    expect(await accounts.listProviders(other)).toHaveLength(1);
  });

  it('解除：最後の 1 つは解除せず、同時に 2 つを解除しても 1 つは残る', async () => {
    const userId = await transactions.run(() => accounts.register(identity('google', 'g1'), now));
    expect(await transactions.run(() => accounts.unlink(userId, 'google'))).toBe('last_provider');
    expect(await transactions.run(() => accounts.unlink(userId, 'line'))).toBe('not_linked');
    expect(await transactions.run(() => accounts.unlink(999, 'google'))).toBe('user_not_found');

    await accounts.link(userId, identity('line', 'l1'), now);
    const results = await Promise.all([
      transactions.run(() => accounts.unlink(userId, 'google')),
      transactions.run(() => accounts.unlink(userId, 'line')),
    ]);
    expect(results.sort()).toEqual(['last_provider', 'unlinked']);
    expect(await accounts.listProviders(userId)).toHaveLength(1);
  });

  it('退会：ユーザーと関連データ（連携・利用設定・リフレッシュトークン・アイテム）を消す', async () => {
    const userId = await transactions.run(() => accounts.register(identity('google', 'g1'), now));
    const other = await transactions.run(() => accounts.register(identity('google', 'g2'), now));
    await db.insert(refreshTokens).values({
      userId,
      familyId: '00000000-0000-4000-8000-000000000001',
      tokenHash: 'a'.repeat(64),
      provider: 'google',
      expiresAt: later,
    });
    await db.insert(items).values({ userId, name: 'n', category: 'tops', deletedAt: now });
    expect(await accounts.exists(userId)).toBe(true);

    await accounts.delete(userId);
    expect(await accounts.exists(userId)).toBe(false);
    expect(await settings.find(userId)).toBeNull();
    expect(await db.select().from(userProviders).where(eq(userProviders.userId, userId))).toEqual([]);
    expect(await db.select().from(refreshTokens)).toEqual([]);
    expect(await db.select().from(items)).toEqual([]);
    expect(await db.select({ id: users.id }).from(users)).toEqual([{ id: other }]);
  });
});
