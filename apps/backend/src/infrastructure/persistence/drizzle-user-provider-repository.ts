import { Provider } from '@cloop/shared';
import { and, asc, eq } from 'drizzle-orm';

import { AccountAlreadyExistsError } from '../../domain/user/account-already-exists-error';
import { UserProvider } from '../../domain/user/entity/user-provider';
import type { UserProviderRepository } from '../../domain/user/repository/user-provider-repository';
import { userProviders } from '../model';
import type { DrizzleTransactionRunner } from './database';
import { enumOf } from './enum';
import { isDuplicateEntry } from './errors';

type Row = typeof userProviders.$inferSelect;

const toEntity = (row: Row) =>
  new UserProvider({ ...row, provider: enumOf(Provider, row.provider, 'user_providers.provider') });

/** 認証プロバイダーの連携（user_providers）の DB のリポジトリ。 */
export class DrizzleUserProviderRepository implements UserProviderRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findByProviderUser(provider: Provider, providerUserId: string): Promise<UserProvider | null> {
    const [row] = await this.db
      .select()
      .from(userProviders)
      .where(and(eq(userProviders.provider, provider), eq(userProviders.providerUserId, providerUserId)))
      .limit(1);
    return row ? toEntity(row) : null;
  }

  async findByUserId(userId: number): Promise<UserProvider[]> {
    const rows = await this.db
      .select()
      .from(userProviders)
      .where(eq(userProviders.userId, userId))
      .orderBy(asc(userProviders.createdAt), asc(userProviders.id));
    return rows.map(toEntity);
  }

  async create(userProvider: UserProvider): Promise<UserProvider> {
    try {
      const [result] = await this.db.insert(userProviders).values({
        userId: userProvider.userId,
        provider: userProvider.provider,
        providerUserId: userProvider.providerUserId,
        email: userProvider.email,
        avatarUrl: userProvider.avatarUrl,
        lastLoginAt: userProvider.lastLoginAt,
        createdAt: userProvider.createdAt,
        updatedAt: userProvider.updatedAt,
      });
      return new UserProvider({ ...userProvider, id: result.insertId });
    } catch (error) {
      if (isDuplicateEntry(error)) throw new AccountAlreadyExistsError({ cause: error });
      throw error;
    }
  }

  async update(userProvider: UserProvider): Promise<void> {
    await this.db
      .update(userProviders)
      .set({
        email: userProvider.email,
        avatarUrl: userProvider.avatarUrl,
        lastLoginAt: userProvider.lastLoginAt,
        updatedAt: userProvider.updatedAt,
      })
      .where(eq(userProviders.id, userProvider.requiredId));
  }

  async delete(id: number): Promise<void> {
    await this.db.delete(userProviders).where(eq(userProviders.id, id));
  }
}
