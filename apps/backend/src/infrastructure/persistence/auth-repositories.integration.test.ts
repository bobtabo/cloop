import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { AccountAlreadyExistsError, type SocialIdentity } from '../../domain/auth';
import { connectTestDatabase, truncateAll } from '../../test/integration/helpers';
import { refreshTokens, userProviders, userSettings } from '../model/schema';
import { DrizzleAccountRepository } from './account-repository';
import { DrizzleTransactionRunner } from './database';
import { DrizzleRefreshTokenRepository } from './refresh-token-repository';

const database = connectTestDatabase();
const { db } = database;
const transactions = new DrizzleTransactionRunner(db);
const accounts = new DrizzleAccountRepository(transactions);
const tokens = new DrizzleRefreshTokenRepository(transactions);

afterAll(() => database.close());
beforeEach(() => truncateAll(database.pool));

const identity = (overrides: Partial<SocialIdentity> = {}): SocialIdentity => ({
  provider: 'google',
  providerUserId: 'google-sub',
  email: 'u@example.test',
  avatarUrl: 'https://avatar.example.test/a.png',
  ...overrides,
});
const now = new Date('2026-12-26T10:00:00+09:00');
const later = new Date('2026-12-27T10:00:00+09:00');

describe('アカウントのリポジトリ', () => {
  it('ユーザー・連携・利用設定（初期値）を作り、プロバイダーとユーザー識別子の組で探す', async () => {
    const userId = await transactions.run(() => accounts.register(identity(), now));
    expect(await accounts.findUserIdByProvider('google', 'google-sub')).toBe(userId);
    expect(await accounts.findUserIdByProvider('line', 'google-sub')).toBeNull();
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));
    expect(settings).toMatchObject({ temperatureTendency: 'normal', region: null, lifestyle: null, version: 0 });
    expect(await accounts.findAvatarUrl(userId, 'google')).toBe('https://avatar.example.test/a.png');
    expect(await accounts.findAvatarUrl(userId, 'amazon')).toBeUndefined();
  });

  it('同じプロバイダーのアカウントの二重登録は AccountAlreadyExistsError（トランザクションは取り消す）', async () => {
    await transactions.run(() => accounts.register(identity(), now));
    await expect(transactions.run(() => accounts.register(identity(), now))).rejects.toBeInstanceOf(
      AccountAlreadyExistsError,
    );
    expect(await db.select().from(userSettings)).toHaveLength(1);
  });

  it('再ログインで、メールアドレス・アバター URL・最終ログイン日時を上書きする', async () => {
    const userId = await transactions.run(() => accounts.register(identity(), now));
    await accounts.recordLogin(userId, identity({ email: null, avatarUrl: null }), later);
    const [link] = await db.select().from(userProviders).where(eq(userProviders.userId, userId));
    expect(link).toMatchObject({ email: null, avatarUrl: null, lastLoginAt: later });
    expect(await accounts.findAvatarUrl(userId, 'google')).toBeNull();
  });
});

describe('リフレッシュトークンのリポジトリ', () => {
  const create = async (userId: number, familyId: string, tokenHash: string, provider: 'google' | 'line' = 'google') =>
    tokens.create({ userId, familyId, tokenHash, provider, expiresAt: later });

  it('ハッシュで探し、使用済みにするのは 1 回だけ（同時のリフレッシュ）', async () => {
    const userId = await transactions.run(() => accounts.register(identity(), now));
    await create(userId, 'family-1', 'a'.repeat(64));
    const record = await tokens.findByHash('a'.repeat(64));
    expect(record).toMatchObject({ userId, familyId: 'family-1', provider: 'google', usedAt: null, revokedAt: null });
    expect(await tokens.markUsed(record!.id, now)).toBe(true);
    expect(await tokens.markUsed(record!.id, now)).toBe(false);
    expect(await tokens.findByHash('b'.repeat(64))).toBeNull();
  });

  it('系列をまとめて無効にし、最後の有効な系列のプロバイダーを返す', async () => {
    const userId = await transactions.run(() => accounts.register(identity(), now));
    await create(userId, 'family-1', 'a'.repeat(64), 'google');
    await create(userId, 'family-2', 'b'.repeat(64), 'line');
    await create(userId, 'family-2', 'c'.repeat(64), 'line');
    expect(await tokens.findLatestActiveProvider(userId, now)).toBe('line');

    expect(await transactions.run(() => tokens.lockFamily(userId, 'family-2'))).toBe(true);
    await tokens.revokeFamily(userId, 'family-2', now);
    expect(await transactions.run(() => tokens.lockFamily(userId, 'family-2'))).toBe(false);
    expect(await transactions.run(() => tokens.lockFamily(userId, 'family-none'))).toBe(false);
    const rows = await db.select().from(refreshTokens).where(eq(refreshTokens.familyId, 'family-2'));
    expect(rows.every((row) => row.revokedAt !== null)).toBe(true);
    expect(await tokens.findLatestActiveProvider(userId, now)).toBe('google');
    // 期限を過ぎた系列は数えない
    expect(await tokens.findLatestActiveProvider(userId, later)).toBeNull();
  });
});
