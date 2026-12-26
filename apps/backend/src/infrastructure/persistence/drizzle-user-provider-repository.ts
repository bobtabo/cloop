import { Provider } from '@cloop/shared';
import { asc, eq } from 'drizzle-orm';

import { AccountAlreadyExistsError } from '../../domain/user/account-already-exists-error';
import type { UserProviderCondition } from '../../domain/user/condition/user-provider-condition';
import { UserProvider } from '../../domain/user/entity/user-provider';
import type { UserProviderRepository } from '../../domain/user/repository/user-provider-repository';
import { userProviders } from '../model';
import { columnValues } from '../../support/repositories/column-values';
import { conditionWhere } from '../../support/repositories/condition-where';
import type { DrizzleTransactionRunner } from './drizzle-transaction-runner';
import { enumOf } from '../../support/enums/enum-guard';
import { isDuplicateEntry } from './errors';

type Row = typeof userProviders.$inferSelect;

const toEntity = (row: Row) =>
  new UserProvider({ ...row, provider: enumOf(Provider, row.provider, 'user_providers.provider') });

const whereOf = (condition: UserProviderCondition) => conditionWhere(userProviders, condition);

/** 認証プロバイダーの連携（user_providers）の DB のリポジトリ。 */
export class DrizzleUserProviderRepository implements UserProviderRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findById(condition: UserProviderCondition): Promise<UserProvider | null> {
    const [row] = await this.db.select().from(userProviders).where(whereOf(condition)).limit(1);
    return row ? toEntity(row) : null;
  }

  async findByCondition(condition: UserProviderCondition): Promise<UserProvider[]> {
    const rows = await this.db
      .select()
      .from(userProviders)
      .where(whereOf(condition))
      .orderBy(asc(userProviders.createdAt), asc(userProviders.id));
    return rows.map(toEntity);
  }

  async create(userProvider: UserProvider): Promise<UserProvider> {
    try {
      const [result] = await this.db.insert(userProviders).values(columnValues(userProviders, userProvider));
      return new UserProvider({ ...userProvider, id: result.insertId });
    } catch (error) {
      if (isDuplicateEntry(error)) throw new AccountAlreadyExistsError({ cause: error });
      throw error;
    }
  }

  async update(userProvider: UserProvider): Promise<void> {
    await this.db
      .update(userProviders)
      // 連携の相手（プロバイダー・ユーザー）と連携日時は変えない
      .set(columnValues(userProviders, userProvider, ['id', 'userId', 'provider', 'providerUserId', 'createdAt']))
      .where(eq(userProviders.id, userProvider.requiredId));
  }

  async delete(userProvider: UserProvider): Promise<void> {
    await this.db.delete(userProviders).where(eq(userProviders.id, userProvider.requiredId));
  }
}
