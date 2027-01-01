/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { count, desc, eq } from 'drizzle-orm';

import type { StaffCondition } from '../../../domain/admin/condition/staff-condition';
import { Staff, type StaffFields } from '../../../domain/admin/entity/staff';
import type { StaffRepository } from '../../../domain/admin/repository/staff-repository';
import { ConflictError } from '../../../errors/conflict-error';
import { staffs } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, hasColumnConditions } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';
import { isDuplicateEntry } from '../errors';

/**
 * 条件の WHERE 句を作ります（列の条件が無ければ、すべて）。
 *
 * @param condition - 検索条件
 * @returns WHERE 句（すべてのときは undefined）
 */
const whereOf = (condition: StaffCondition) =>
  hasColumnConditions(staffs, condition) ? conditionWhere(staffs, condition) : undefined;

/**
 * 行からエンティティを作ります（権限・利用状態の列は、区分値の値だけを書き込む）。
 *
 * @param row - staffs の行
 * @returns アカウントのエンティティ
 */
const toEntity = (row: typeof staffs.$inferSelect): Staff => new Staff(row as StaffFields);

/**
 * 管理サイトのアカウント（staffs）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleStaffRepository implements StaffRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクションの実行（いまのトランザクションの接続を使う）
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまの接続を返します。
   *
   * @returns Drizzle の接続
   */
  private get db() {
    return this.transactions.executor();
  }

  /**
   * {@inheritDoc StaffRepository.findById}
   */
  async findById(condition: StaffCondition): Promise<Staff | null> {
    const [row] = await this.db.select().from(staffs).where(conditionWhere(staffs, condition)).limit(1);
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc StaffRepository.lockById}
   */
  async lockById(condition: StaffCondition): Promise<Staff | null> {
    const [row] = await this.db.select().from(staffs).where(conditionWhere(staffs, condition)).for('update');
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc StaffRepository.findByCondition}
   */
  async findByCondition(condition: StaffCondition): Promise<Staff[]> {
    const query = this.db
      .select()
      .from(staffs)
      .where(whereOf(condition))
      .orderBy(desc(staffs.createdAt), desc(staffs.id));
    const limited =
      condition.limit === null
        ? query
        : query.limit(condition.limit).offset((Math.max(condition.page ?? 1, 1) - 1) * condition.limit);
    const rows = condition.forUpdate ? await limited.for('update') : await limited;
    return rows.map(toEntity);
  }

  /**
   * {@inheritDoc StaffRepository.countByCondition}
   */
  async countByCondition(condition: StaffCondition): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(staffs).where(whereOf(condition));
    return row?.total ?? 0;
  }

  /**
   * {@inheritDoc StaffRepository.create}
   */
  async create(account: Staff): Promise<Staff> {
    try {
      const [result] = await this.db.insert(staffs).values(columnValues(staffs, account));
      return new Staff({ ...account, id: result.insertId });
    } catch (error) {
      // 同じ Google のアカウントの初回ログインが、同時に 2 回来たとき
      if (isDuplicateEntry(error)) throw new ConflictError('duplicated_request', 'staff_exists');
      throw error;
    }
  }

  /**
   * {@inheritDoc StaffRepository.update}
   */
  async update(account: Staff): Promise<void> {
    await this.db
      .update(staffs)
      // Google の利用者 ID と登録日時は変えない
      .set(columnValues(staffs, account, ['id', 'googleUserId', 'createdAt']))
      .where(eq(staffs.id, account.requiredId));
  }
}
