import { Provider } from '@cloop/shared';
import { and, asc, eq, type SQL } from 'drizzle-orm';

import { AccountAlreadyExistsError } from '../../domain/user/account-already-exists-error';
import type { UserProviderCondition } from '../../domain/user/condition/user-provider-condition';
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

  async findByCondition(condition: UserProviderCondition): Promise<UserProvider[]> {
    const filters: SQL[] = [];
    if (condition.userId !== null) filters.push(eq(userProviders.userId, condition.userId));
    if (condition.provider !== null) filters.push(eq(userProviders.provider, condition.provider));
    if (condition.providerUserId !== null) filters.push(eq(userProviders.providerUserId, condition.providerUserId));
    if (filters.length === 0) throw new Error('連携の検索条件がありません');
    const rows = await this.db
      .select()
      .from(userProviders)
      .where(and(...filters))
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

  async delete(userProvider: UserProvider): Promise<void> {
    await this.db.delete(userProviders).where(eq(userProviders.id, userProvider.requiredId));
  }
}
