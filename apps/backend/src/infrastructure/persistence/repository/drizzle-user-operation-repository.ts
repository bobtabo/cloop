/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { count, desc } from 'drizzle-orm';

import type { UserOperationCondition } from '../../../domain/user/condition/user-operation-condition';
import { UserOperation, type UserOperationFields } from '../../../domain/user/entity/user-operation';
import type { UserOperationRepository } from '../../../domain/user/repository/user-operation-repository';
import { userOperations } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, hasColumnConditions } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

/**
 * 条件の WHERE を返します（列の条件が無ければ undefined）。
 *
 * @param condition - 検索条件
 * @returns WHERE の式
 */
const whereOf = (condition: UserOperationCondition) =>
  hasColumnConditions(userOperations, condition) ? conditionWhere(userOperations, condition) : undefined;

/**
 * 管理サイトからの利用者への操作の記録（user_operations）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleUserOperationRepository implements UserOperationRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクション
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまのトランザクションの実行者を返します。
   *
   * @returns 実行者
   */
  private get db() {
    return this.transactions.executor();
  }

  /** {@inheritDoc UserOperationRepository.findByCondition} */
  async findByCondition(condition: UserOperationCondition): Promise<UserOperation[]> {
    const query = this.db
      .select()
      .from(userOperations)
      .where(whereOf(condition))
      .orderBy(desc(userOperations.operatedAt), desc(userOperations.id));
    const rows =
      condition.limit === null
        ? await query
        : await query.limit(condition.limit).offset((Math.max(condition.page ?? 1, 1) - 1) * condition.limit);
    return rows.map((row) => new UserOperation(row as UserOperationFields));
  }

  /** {@inheritDoc UserOperationRepository.countByCondition} */
  async countByCondition(condition: UserOperationCondition): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(userOperations).where(whereOf(condition));
    return row?.total ?? 0;
  }

  /** {@inheritDoc UserOperationRepository.create} */
  async create(operation: UserOperation): Promise<UserOperation> {
    const [result] = await this.db.insert(userOperations).values(columnValues(userOperations, operation));
    return new UserOperation({ ...operation, id: result.insertId });
  }
}
