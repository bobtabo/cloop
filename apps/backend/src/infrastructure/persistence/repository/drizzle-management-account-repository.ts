/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { count, desc, eq } from 'drizzle-orm';

import type { ManagementAccountCondition } from '../../../domain/admin/condition/management-account-condition';
import { ManagementAccount, type ManagementAccountFields } from '../../../domain/admin/entity/management-account';
import type { ManagementAccountRepository } from '../../../domain/admin/repository/management-account-repository';
import { ConflictError } from '../../../errors/conflict-error';
import { managementAccounts } from '../../model';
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
const whereOf = (condition: ManagementAccountCondition) =>
  hasColumnConditions(managementAccounts, condition) ? conditionWhere(managementAccounts, condition) : undefined;

/**
 * 行からエンティティを作ります（権限・利用状態の列は、区分値の値だけを書き込む）。
 *
 * @param row - management_accounts の行
 * @returns アカウントのエンティティ
 */
const toEntity = (row: typeof managementAccounts.$inferSelect): ManagementAccount =>
  new ManagementAccount(row as ManagementAccountFields);

/**
 * 管理サイトのアカウント（management_accounts）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleManagementAccountRepository implements ManagementAccountRepository {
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
   * {@inheritDoc ManagementAccountRepository.findById}
   */
  async findById(condition: ManagementAccountCondition): Promise<ManagementAccount | null> {
    const [row] = await this.db
      .select()
      .from(managementAccounts)
      .where(conditionWhere(managementAccounts, condition))
      .limit(1);
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc ManagementAccountRepository.lockById}
   */
  async lockById(condition: ManagementAccountCondition): Promise<ManagementAccount | null> {
    const [row] = await this.db
      .select()
      .from(managementAccounts)
      .where(conditionWhere(managementAccounts, condition))
      .for('update');
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc ManagementAccountRepository.findByCondition}
   */
  async findByCondition(condition: ManagementAccountCondition): Promise<ManagementAccount[]> {
    const query = this.db
      .select()
      .from(managementAccounts)
      .where(whereOf(condition))
      .orderBy(desc(managementAccounts.createdAt), desc(managementAccounts.id));
    const limited =
      condition.limit === null
        ? query
        : query.limit(condition.limit).offset((Math.max(condition.page ?? 1, 1) - 1) * condition.limit);
    const rows = condition.forUpdate ? await limited.for('update') : await limited;
    return rows.map(toEntity);
  }

  /**
   * {@inheritDoc ManagementAccountRepository.countByCondition}
   */
  async countByCondition(condition: ManagementAccountCondition): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(managementAccounts).where(whereOf(condition));
    return row?.total ?? 0;
  }

  /**
   * {@inheritDoc ManagementAccountRepository.create}
   */
  async create(account: ManagementAccount): Promise<ManagementAccount> {
    try {
      const [result] = await this.db.insert(managementAccounts).values(columnValues(managementAccounts, account));
      return new ManagementAccount({ ...account, id: result.insertId });
    } catch (error) {
      // 同じ Google のアカウントの初回ログインが、同時に 2 回来たとき
      if (isDuplicateEntry(error)) throw new ConflictError('duplicated_request', 'management_account_exists');
      throw error;
    }
  }

  /**
   * {@inheritDoc ManagementAccountRepository.update}
   */
  async update(account: ManagementAccount): Promise<void> {
    await this.db
      .update(managementAccounts)
      // Google の利用者 ID と登録日時は変えない
      .set(columnValues(managementAccounts, account, ['id', 'googleUserId', 'createdAt']))
      .where(eq(managementAccounts.id, account.requiredId));
  }
}
