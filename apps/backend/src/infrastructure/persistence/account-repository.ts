import type { Provider } from '@cloop/shared';
import { and, eq } from 'drizzle-orm';

import { type AccountRepository, AccountAlreadyExistsError, type SocialIdentity } from '../../domain/auth';
import { userProviders, users, userSettings } from '../model/schema';
import type { DrizzleTransactionRunner } from './database';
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
}
