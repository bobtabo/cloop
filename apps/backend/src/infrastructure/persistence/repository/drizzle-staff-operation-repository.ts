/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { asc } from 'drizzle-orm';

import type { StaffApprovalCondition } from '../../../domain/admin/condition/staff-approval-condition';
import { StaffApproval, type StaffApprovalFields } from '../../../domain/admin/entity/staff-approval';
import type { StaffApprovalRepository } from '../../../domain/admin/repository/staff-approval-repository';
import { staffApprovals } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

/**
 * 利用承認の記録（staff_approvals）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleStaffApprovalRepository implements StaffApprovalRepository {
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
   * {@inheritDoc StaffApprovalRepository.findByCondition}
   */
  async findByCondition(condition: StaffApprovalCondition): Promise<StaffApproval[]> {
    const rows = await this.db
      .select()
      .from(staffApprovals)
      .where(conditionWhere(staffApprovals, condition))
      .orderBy(asc(staffApprovals.decidedAt), asc(staffApprovals.id));
    return rows.map((row) => new StaffApproval(row as StaffApprovalFields));
  }

  /**
   * {@inheritDoc StaffApprovalRepository.create}
   */
  async create(approval: StaffApproval): Promise<StaffApproval> {
    const [result] = await this.db.insert(staffApprovals).values(columnValues(staffApprovals, approval));
    return new StaffApproval({ ...approval, id: result.insertId });
  }
}
