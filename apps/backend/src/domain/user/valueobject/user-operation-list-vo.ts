/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { UserOperationVo } from './user-operation-vo';

/**
 * 利用者への操作の履歴の 1 ページの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserOperationListVo {
  /** そのページの記録（操作の新しい順）。 */
  readonly operations!: readonly UserOperationVo[];
  readonly total!: number;
  readonly page!: number;
  readonly limit!: number;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<UserOperationListVo, never>) {
    assign(this, fields);
  }
}
