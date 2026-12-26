import { Provider } from '@cloop/shared';
import { and, asc, eq } from 'drizzle-orm';

import { AccountAlreadyExistsError } from '../../domain/user/account-already-exists-error';
import type { UserProviderCondition } from '../../domain/user/condition/user-provider-condition';
import { UserProvider } from '../../domain/user/entity/user-provider';
import type { UserProviderRepository } from '../../domain/user/repository/user-provider-repository';
import { userProviders } from '../model';
import { conditionField } from './condition-field';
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

  async findByUserId(condition: UserProviderCondition): Promise<UserProvider[]> {
    const rows = await this.db
      .select()
      .from(userProviders)
      .where(eq(userProviders.userId, conditionField(condition.userId, 'userId')))
      .orderBy(asc(userProviders.createdAt), asc(userProviders.id));
    return rows.map(toEntity);
  }

  async findByProviderUser(condition: UserProviderCondition): Promise<UserProvider | null> {
    const [row] = await this.db
      .select()
      .from(userProviders)
      .where(
        and(
          eq(userProviders.provider, conditionField(condition.provider, 'provider')),
          eq(userProviders.providerUserId, conditionField(condition.providerUserId, 'providerUserId')),
        ),
      )
      .limit(1);
    return row ? toEntity(row) : null;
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
