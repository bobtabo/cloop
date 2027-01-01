/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, StaffOperationType, StaffRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** アカウントへの操作の記録の列（staff_operations）。 */
export type StaffOperationFields = {
  /** 未登録は null。 */
  id: number | null;
  staffId: number;
  operation: StaffOperationType;
  /** 権限の変更のときだけ。 */
  fromRole: StaffRole | null;
  /** 権限の変更のときだけ。 */
  toRole: StaffRole | null;
  /** 最初の Administrator の登録のコマンドは null。 */
  operatorStaffId: number | null;
  channel: ApprovalChannel;
  operatedAt: Date;
  createdAt: Date;
};

/**
 * アカウントへの操作の記録（staff_operations の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffOperation {
  id!: number | null;
  staffId!: number;
  operation!: StaffOperationType;
  fromRole!: StaffRole | null;
  toRole!: StaffRole | null;
  operatorStaffId!: number | null;
  channel!: ApprovalChannel;
  operatedAt!: Date;
  createdAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: StaffOperationFields) {
    assign(this, fields);
  }

  /**
   * 登録済みの ID を返します。
   *
   * @returns 記録の ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録の記録です');
    return this.id;
  }
}
