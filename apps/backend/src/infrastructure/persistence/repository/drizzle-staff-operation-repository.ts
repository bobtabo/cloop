/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { count, desc } from 'drizzle-orm';

import type { StaffOperationCondition } from '../../../domain/admin/condition/staff-operation-condition';
import { StaffOperation, type StaffOperationFields } from '../../../domain/admin/entity/staff-operation';
import type { StaffOperationRepository } from '../../../domain/admin/repository/staff-operation-repository';
import { staffOperations } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, hasColumnConditions } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

/**
 * 条件の WHERE を返します（列の条件が無ければ undefined）。
 *
 * @param condition - 検索条件
 * @returns WHERE の式
 */
const whereOf = (condition: StaffOperationCondition) =>
  hasColumnConditions(staffOperations, condition) ? conditionWhere(staffOperations, condition) : undefined;

/**
 * アカウントへの操作の記録（staff_operations）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleStaffOperationRepository implements StaffOperationRepository {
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

  /** {@inheritDoc StaffOperationRepository.findByCondition} */
  async findByCondition(condition: StaffOperationCondition): Promise<StaffOperation[]> {
    const query = this.db
      .select()
      .from(staffOperations)
      .where(whereOf(condition))
      .orderBy(desc(staffOperations.operatedAt), desc(staffOperations.id));
    const rows =
      condition.limit === null
        ? await query
        : await query.limit(condition.limit).offset((Math.max(condition.page ?? 1, 1) - 1) * condition.limit);
    return rows.map((row) => new StaffOperation(row as StaffOperationFields));
  }

  /** {@inheritDoc StaffOperationRepository.countByCondition} */
  async countByCondition(condition: StaffOperationCondition): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(staffOperations).where(whereOf(condition));
    return row?.total ?? 0;
  }

  /** {@inheritDoc StaffOperationRepository.create} */
  async create(operation: StaffOperation): Promise<StaffOperation> {
    const [result] = await this.db.insert(staffOperations).values(columnValues(staffOperations, operation));
    return new StaffOperation({ ...operation, id: result.insertId });
  }
}
