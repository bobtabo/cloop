/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserOperationType } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { UserOperationFields } from '../entity/user-operation';

/**
 * 管理サイトからの利用者への操作の記録（user_operations）の検索条件クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserOperationCondition {
  readonly id: number | null = null;
  readonly userId: number | null = null;
  readonly operation: UserOperationType | null = null;
  readonly reason: string | null = null;
  readonly operatorStaffId: number | null = null;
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
  constructor(fields: Partial<UserOperationFields & { limit: number; page: number }> = {}) {
    assign(this, fields);
  }
}
