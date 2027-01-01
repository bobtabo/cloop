/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, ApprovalResult } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { StaffApprovalFields } from '../entity/staff-approval';

/**
 * 利用承認の記録（staff_approvals）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffApprovalCondition {
  readonly id: number | null = null;
  readonly staffId: number | null = null;
  readonly result: ApprovalResult | null = null;
  readonly approverStaffId: number | null = null;
  readonly channel: ApprovalChannel | null = null;
  readonly decidedAt: Date | null = null;
  readonly createdAt: Date | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<StaffApprovalFields> = {}) {
    assign(this, fields);
  }
}
