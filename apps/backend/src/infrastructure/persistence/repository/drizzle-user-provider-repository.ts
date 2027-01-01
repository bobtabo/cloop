/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider } from '@cloop/shared';
import { asc, eq } from 'drizzle-orm';

import { AccountAlreadyExistsError } from '../../../domain/user/account-already-exists-error';
import type { UserProviderCondition } from '../../../domain/user/condition/user-provider-condition';
import { UserProvider } from '../../../domain/user/entity/user-provider';
import type { UserProviderRepository } from '../../../domain/user/repository/user-provider-repository';
import { userProviders } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';
import { enumOf } from '../../../support/enums/enum-guard';
import { isDuplicateEntry } from '../errors';

type Row = typeof userProviders.$inferSelect;

/**
 * 行をエンティティにします。
 *
 * @param row - user_providers の行
 * @returns 連携のエンティティ
 */
const toEntity = (row: Row) =>
  new UserProvider({ ...row, provider: enumOf(Provider, row.provider, 'user_providers.provider') });

/**
 * Condition の項目で絞る条件を作ります。
 *
 * @param condition - 検索条件
 * @returns WHERE の条件
 */
const whereOf = (condition: UserProviderCondition) =>
  conditionWhere(userProviders, condition, { convert: { userIds: 'userId' } });

/**
 * 認証プロバイダーの連携（user_providers）の DB の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleUserProviderRepository implements UserProviderRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクションの実行
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまのクエリの投げ先を返します（トランザクションの中なら同じトランザクション）。
   *
   * @returns クエリの投げ先
   */
  private get db() {
    return this.transactions.executor();
  }

  /**
   * {@inheritDoc UserProviderRepository.findById}
   */
  async findById(condition: UserProviderCondition): Promise<UserProvider | null> {
    const [row] = await this.db.select().from(userProviders).where(whereOf(condition)).limit(1);
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc UserProviderRepository.findByCondition}
   */
  async findByCondition(condition: UserProviderCondition): Promise<UserProvider[]> {
    const rows = await this.db
      .select()
      .from(userProviders)
      .where(whereOf(condition))
      .orderBy(asc(userProviders.createdAt), asc(userProviders.id));
    return rows.map(toEntity);
  }

  /**
   * {@inheritDoc UserProviderRepository.create}
   */
  async create(userProvider: UserProvider): Promise<UserProvider> {
    try {
      const [result] = await this.db.insert(userProviders).values(columnValues(userProviders, userProvider));
      return new UserProvider({ ...userProvider, id: result.insertId });
    } catch (error) {
      if (isDuplicateEntry(error)) throw new AccountAlreadyExistsError({ cause: error });
      throw error;
    }
  }

  /**
   * {@inheritDoc UserProviderRepository.update}
   */
  async update(userProvider: UserProvider): Promise<void> {
    await this.db
      .update(userProviders)
      // 連携の相手（プロバイダー・ユーザー）と連携日時は変えない
      .set(columnValues(userProviders, userProvider, ['id', 'userId', 'provider', 'providerUserId', 'createdAt']))
      .where(eq(userProviders.id, userProvider.requiredId));
  }

  /**
   * {@inheritDoc UserProviderRepository.delete}
   */
  async delete(userProvider: UserProvider): Promise<void> {
    await this.db.delete(userProviders).where(eq(userProviders.id, userProvider.requiredId));
  }
}
