/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, StaffOperationType, StaffRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { StaffOperationFields } from '../entity/staff-operation';

/**
 * アカウントへの操作の記録（staff_operations）の検索条件クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffOperationCondition {
  readonly id: number | null = null;
  readonly staffId: number | null = null;
  readonly operation: StaffOperationType | null = null;
  readonly fromRole: StaffRole | null = null;
  readonly toRole: StaffRole | null = null;
  readonly operatorStaffId: number | null = null;
  readonly channel: ApprovalChannel | null = null;
  readonly operatedAt: Date | null = null;
  readonly createdAt: Date | null = null;
  /** 1 ページの件数（null はすべて）。 */
  readonly limit: number | null = null;
  /** ページ番号（1 から）。 */
  readonly page: number | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<StaffOperationFields & { limit: number; page: number }> = {}) {
    assign(this, fields);
  }
}
