/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { Staff } from '../entity/staff';

/**
 * 管理サイトのアカウントの一覧（1 ページ）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffListVo {
  /** そのページのアカウント。 */
  readonly accounts!: readonly Staff[];
  /** 全件数。 */
  readonly total!: number;
  /** ページ番号。 */
  readonly page!: number;
  /** 1 ページの件数。 */
  readonly limit!: number;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<StaffListVo, never>) {
    assign(this, fields);
  }
}
