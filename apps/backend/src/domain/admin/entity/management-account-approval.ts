/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, ApprovalResult } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** 利用承認の記録の列（management_account_approvals）。 */
export type ManagementAccountApprovalFields = {
  /** 未登録は null。 */
  id: number | null;
  managementAccountId: number;
  result: ApprovalResult;
  /** 最初の Administrator の登録のコマンドは null。 */
  approverAccountId: number | null;
  channel: ApprovalChannel;
  decidedAt: Date;
  createdAt: Date;
};

/**
 * 利用承認の記録（management_account_approvals の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountApproval {
  id!: number | null;
  managementAccountId!: number;
  result!: ApprovalResult;
  approverAccountId!: number | null;
  channel!: ApprovalChannel;
  decidedAt!: Date;
  createdAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: ManagementAccountApprovalFields) {
    assign(this, fields);
  }
}
