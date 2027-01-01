/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { Staff } from '../entity/staff';
import type { StaffOperation } from '../entity/staff-operation';

/**
 * アカウントへの操作の履歴の 1 ページの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffOperationListVo {
  /** そのページの記録（操作の新しい順）。 */
  readonly operations!: readonly StaffOperation[];
  /** 記録に出てくるアカウント（操作された人・操作した人、削除したアカウントも含む）。 */
  readonly accounts!: readonly Staff[];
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
