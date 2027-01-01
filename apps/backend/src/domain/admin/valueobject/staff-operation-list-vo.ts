/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { StaffOperationVo } from './staff-operation-vo';

/**
 * アカウントへの操作の履歴の 1 ページの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffOperationListVo {
  /** そのページの記録（操作の新しい順、削除したアカウントの記録も含む）。 */
  readonly operations!: readonly StaffOperationVo[];
  /** 全件数。 */
  readonly total!: number;
  readonly page!: number;
  readonly limit!: number;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<StaffOperationListVo, never>) {
    assign(this, fields);
  }
}
