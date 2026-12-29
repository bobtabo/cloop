/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountApprovalCondition } from '../condition/management-account-approval-condition';
import type { ManagementAccountApproval } from '../entity/management-account-approval';

/**
 * 利用承認の記録（management_account_approvals）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ManagementAccountApprovalRepository {
  /**
   * 条件に合う記録を、承認した順に検索します。
   *
   * @param condition - 検索条件
   * @returns 記録のエンティティの一覧
   */
  findByCondition(condition: ManagementAccountApprovalCondition): Promise<ManagementAccountApproval[]>;
  /**
   * 記録を登録します。
   *
   * @param approval - 登録する記録
   * @returns ID の入った記録
   */
  create(approval: ManagementAccountApproval): Promise<ManagementAccountApproval>;
}
