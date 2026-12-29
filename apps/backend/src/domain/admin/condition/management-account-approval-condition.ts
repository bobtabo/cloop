/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, ApprovalResult } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { ManagementAccountApprovalFields } from '../entity/management-account-approval';

/**
 * 利用承認の記録（management_account_approvals）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountApprovalCondition {
  readonly id: number | null = null;
  readonly managementAccountId: number | null = null;
  readonly result: ApprovalResult | null = null;
  readonly approverAccountId: number | null = null;
  readonly channel: ApprovalChannel | null = null;
  readonly decidedAt: Date | null = null;
  readonly createdAt: Date | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<ManagementAccountApprovalFields> = {}) {
    assign(this, fields);
  }
}
