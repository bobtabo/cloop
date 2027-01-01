/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, ApprovalResult } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** 利用承認の記録の列（staff_approvals）。 */
export type StaffApprovalFields = {
  /** 未登録は null。 */
  id: number | null;
  staffId: number;
  result: ApprovalResult;
  /** 最初の Administrator の登録のコマンドは null。 */
  approverStaffId: number | null;
  channel: ApprovalChannel;
  decidedAt: Date;
  createdAt: Date;
};

/**
 * 利用承認の記録（staff_approvals の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffApproval {
  id!: number | null;
  staffId!: number;
  result!: ApprovalResult;
  approverStaffId!: number | null;
  channel!: ApprovalChannel;
  decidedAt!: Date;
  createdAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: StaffApprovalFields) {
    assign(this, fields);
  }
}
