/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffApprovalCondition } from '../condition/staff-approval-condition';
import type { StaffApproval } from '../entity/staff-approval';

/**
 * 利用承認の記録（staff_approvals）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface StaffApprovalRepository {
  /**
   * 条件に合う記録を、承認した順に検索します。
   *
   * @param condition - 検索条件
   * @returns 記録のエンティティの一覧
   */
  findByCondition(condition: StaffApprovalCondition): Promise<StaffApproval[]>;
  /**
   * 記録を登録します。
   *
   * @param approval - 登録する記録
   * @returns ID の入った記録
   */
  create(approval: StaffApproval): Promise<StaffApproval>;
}
