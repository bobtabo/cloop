/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { and, count, desc, eq, gt, isNull, lte, or } from 'drizzle-orm';

import type { MaintenanceCondition } from '../../../domain/maintenance/condition/maintenance-condition';
import { Maintenance } from '../../../domain/maintenance/entity/maintenance';
import type { MaintenanceRepository } from '../../../domain/maintenance/repository/maintenance-repository';
import { maintenances } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, hasColumnConditions } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

/**
 * 日時に終わっていないメンテナンスの WHERE を返します。
 *
 * @param at - 日時
 * @returns WHERE の式
 */
const openWhere = (at: Date) =>
  and(
    isNull(maintenances.cancelledAt),
    isNull(maintenances.endedAt),
    or(isNull(maintenances.endAt), gt(maintenances.endAt, at)),
  );

/**
 * 条件の WHERE を返します（条件が無ければ undefined）。
 *
 * @param condition - 検索条件
 * @returns WHERE の式
 */
const whereOf = (condition: MaintenanceCondition) =>
  and(
    hasColumnConditions(maintenances, condition) ? conditionWhere(maintenances, condition) : undefined,
    condition.openAt === null ? undefined : openWhere(condition.openAt),
    condition.runningAt === null
      ? undefined
      : and(openWhere(condition.runningAt), lte(maintenances.startAt, condition.runningAt)),
  );

/**
 * メンテナンス（maintenances）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleMaintenanceRepository implements MaintenanceRepository {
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

  /** {@inheritDoc MaintenanceRepository.lockById} */
  async lockById(condition: MaintenanceCondition): Promise<Maintenance | null> {
    const [row] = await this.db.select().from(maintenances).where(whereOf(condition)).for('update');
    return row ? new Maintenance(row) : null;
  }

  /** {@inheritDoc MaintenanceRepository.findByCondition} */
  async findByCondition(condition: MaintenanceCondition): Promise<Maintenance[]> {
    const query = this.db
      .select()
      .from(maintenances)
      .where(whereOf(condition))
      .orderBy(desc(maintenances.startAt), desc(maintenances.id));
    const limited =
      condition.limit === null
        ? query
        : query.limit(condition.limit).offset((Math.max(condition.page ?? 1, 1) - 1) * condition.limit);
    const rows = condition.forUpdate ? await limited.for('update') : await limited;
    return rows.map((row) => new Maintenance(row));
  }

  /** {@inheritDoc MaintenanceRepository.countByCondition} */
  async countByCondition(condition: MaintenanceCondition): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(maintenances).where(whereOf(condition));
    return row?.total ?? 0;
  }

  /** {@inheritDoc MaintenanceRepository.create} */
  async create(maintenance: Maintenance): Promise<Maintenance> {
    const [result] = await this.db.insert(maintenances).values(columnValues(maintenances, maintenance));
    return new Maintenance({ ...maintenance, id: result.insertId });
  }

  /** {@inheritDoc MaintenanceRepository.update} */
  async update(maintenance: Maintenance): Promise<void> {
    await this.db
      .update(maintenances)
      // 作った人・日時は変えない
      .set(columnValues(maintenances, maintenance, ['id', 'createdStaffId', 'createdAt']))
      .where(eq(maintenances.id, maintenance.requiredId));
  }
}
