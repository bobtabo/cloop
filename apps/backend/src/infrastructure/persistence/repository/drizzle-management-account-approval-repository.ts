/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { asc } from 'drizzle-orm';

import type { ManagementAccountApprovalCondition } from '../../../domain/admin/condition/management-account-approval-condition';
import {
  ManagementAccountApproval,
  type ManagementAccountApprovalFields,
} from '../../../domain/admin/entity/management-account-approval';
import type { ManagementAccountApprovalRepository } from '../../../domain/admin/repository/management-account-approval-repository';
import { managementAccountApprovals } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

/**
 * 利用承認の記録（management_account_approvals）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleManagementAccountApprovalRepository implements ManagementAccountApprovalRepository {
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
   * {@inheritDoc ManagementAccountApprovalRepository.findByCondition}
   */
  async findByCondition(condition: ManagementAccountApprovalCondition): Promise<ManagementAccountApproval[]> {
    const rows = await this.db
      .select()
      .from(managementAccountApprovals)
      .where(conditionWhere(managementAccountApprovals, condition))
      .orderBy(asc(managementAccountApprovals.decidedAt), asc(managementAccountApprovals.id));
    return rows.map((row) => new ManagementAccountApproval(row as ManagementAccountApprovalFields));
  }

  /**
   * {@inheritDoc ManagementAccountApprovalRepository.create}
   */
  async create(approval: ManagementAccountApproval): Promise<ManagementAccountApproval> {
    const [result] = await this.db
      .insert(managementAccountApprovals)
      .values(columnValues(managementAccountApprovals, approval));
    return new ManagementAccountApproval({ ...approval, id: result.insertId });
  }
}
