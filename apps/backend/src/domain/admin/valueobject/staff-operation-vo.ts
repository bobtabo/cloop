/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, StaffOperationType, StaffRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { Staff } from '../entity/staff';
import type { StaffOperation } from '../entity/staff-operation';

/**
 * アカウントへの操作の記録（操作された人・操作した人の名前つき）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffOperationVo {
  readonly id!: number;
  /** 操作されたアカウント。 */
  readonly staff!: { id: number; name: string | null; email: string };
  readonly operation!: StaffOperationType;
  readonly fromRole!: StaffRole | null;
  readonly toRole!: StaffRole | null;
  /** 操作した人の名前（最初の Administrator の登録のコマンドは null）。 */
  readonly operatorName!: string | null;
  readonly channel!: ApprovalChannel;
  readonly operatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<StaffOperationVo, never>) {
    assign(this, fields);
  }

  /**
   * 操作の記録と、記録に出てくるアカウントから作ります。
   *
   * @param operation - 操作の記録
   * @param accounts - アカウント（ID ごと）
   * @returns 値オブジェクト
   */
  static of(operation: StaffOperation, accounts: ReadonlyMap<number, Staff>): StaffOperationVo {
    const staff = accounts.get(operation.staffId);
    const operator = operation.operatorStaffId === null ? undefined : accounts.get(operation.operatorStaffId);
    return new StaffOperationVo({
      ...operation,
      id: operation.requiredId,
      staff: { id: operation.staffId, name: staff?.name ?? null, email: staff?.email ?? '' },
      operatorName: operator?.displayName ?? null,
    });
  }
}
