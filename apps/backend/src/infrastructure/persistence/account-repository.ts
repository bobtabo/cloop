import { Provider } from '@cloop/shared';
import { and, asc, count, eq } from 'drizzle-orm';

import type { ProviderLinkRecord, UnlinkResult } from '../../domain/account';
import { type AccountRepository, AccountAlreadyExistsError, type SocialIdentity } from '../../domain/auth';
import { userProviders, users, userSettings } from '../model/schema';
import type { DrizzleTransactionRunner } from './database';
import { enumOf } from './enum';
import { isDuplicateEntry } from './errors';

/** 初回登録の利用設定（体感の傾向は「普通」。活動地域・ライフスタイルは未設定。#20・#27）。 */
const INITIAL_TEMPERATURE_TENDENCY = 'normal';

/** アカウント（users・user_providers・user_settings）の DB のリポジトリ（#27）。 */
export class DrizzleAccountRepository implements AccountRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  async findUserIdByProvider(provider: Provider, providerUserId: string): Promise<number | null> {
    const [row] = await this.transactions
      .executor()
      .select({ userId: userProviders.userId })
      .from(userProviders)
      .where(and(eq(userProviders.provider, provider), eq(userProviders.providerUserId, providerUserId)))
      .limit(1);
    return row?.userId ?? null;
  }

  async register(identity: SocialIdentity, now: Date): Promise<number> {
    const db = this.transactions.executor();
    try {
      const [created] = await db.insert(users).values({ createdAt: now, updatedAt: now });
      const userId = created.insertId;
      await db.insert(userProviders).values({
        userId,
        provider: identity.provider,
        providerUserId: identity.providerUserId,
        email: identity.email,
        avatarUrl: identity.avatarUrl,
        lastLoginAt: now,
        createdAt: now,
        updatedAt: now,
      });
      await db
        .insert(userSettings)
        .values({ userId, temperatureTendency: INITIAL_TEMPERATURE_TENDENCY, updatedAt: now });
      return userId;
    } catch (error) {
      if (isDuplicateEntry(error)) throw new AccountAlreadyExistsError({ cause: error });
      throw error;
    }
  }

  async recordLogin(userId: number, identity: SocialIdentity, now: Date): Promise<void> {
    await this.transactions
      .executor()
      .update(userProviders)
      .set({ email: identity.email, avatarUrl: identity.avatarUrl, lastLoginAt: now, updatedAt: now })
      .where(and(eq(userProviders.userId, userId), eq(userProviders.provider, identity.provider)));
  }

  async findAvatarUrl(userId: number, provider: Provider): Promise<string | null | undefined> {
    const [row] = await this.transactions
      .executor()
      .select({ avatarUrl: userProviders.avatarUrl })
      .from(userProviders)
      .where(and(eq(userProviders.userId, userId), eq(userProviders.provider, provider)))
      .limit(1);
    return row ? row.avatarUrl : undefined;
  }

  async exists(userId: number): Promise<boolean> {
    const [row] = await this.transactions
      .executor()
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return row !== undefined;
  }

  async listProviders(userId: number): Promise<ProviderLinkRecord[]> {
    const rows = await this.transactions
      .executor()
      .select({ provider: userProviders.provider, createdAt: userProviders.createdAt })
      .from(userProviders)
      .where(eq(userProviders.userId, userId))
      .orderBy(asc(userProviders.createdAt), asc(userProviders.id));
    return rows.map((row) => ({
      provider: enumOf(Provider, row.provider, 'user_providers.provider'),
      linkedAt: row.createdAt,
    }));
  }

  async link(userId: number, identity: SocialIdentity, now: Date): Promise<void> {
    try {
      await this.transactions.executor().insert(userProviders).values({
        userId,
        provider: identity.provider,
        providerUserId: identity.providerUserId,
        email: identity.email,
        avatarUrl: identity.avatarUrl,
        createdAt: now,
        updatedAt: now,
      });
    } catch (error) {
      if (isDuplicateEntry(error)) throw new AccountAlreadyExistsError({ cause: error });
      throw error;
    }
  }

  async unlink(userId: number, provider: Provider): Promise<UnlinkResult> {
    const db = this.transactions.executor();
    // ユーザーの行をロックし、同じユーザーの解除を順に並べる（2 つを同時に解除して 0 件にしない。#27）
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
    if (!user) return 'user_not_found';
    const [linked] = await db.select({ total: count() }).from(userProviders).where(eq(userProviders.userId, userId));
    const [target] = await db
      .select({ id: userProviders.id })
      .from(userProviders)
      .where(and(eq(userProviders.userId, userId), eq(userProviders.provider, provider)))
      .limit(1);
    if (!target) return 'not_linked';
    if ((linked?.total ?? 0) <= 1) return 'last_provider';
    await db.delete(userProviders).where(eq(userProviders.id, target.id));
    return 'unlinked';
  }

  async delete(userId: number): Promise<void> {
    await this.transactions.executor().delete(users).where(eq(users.id, userId));
  }
}
