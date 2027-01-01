/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';

/**
 * メンテナンス中の知らせ（スマホアプリに出す）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceNoticeVo {
  /** スマホアプリに出す文言。 */
  readonly message!: string;
  /** 終了の予定の日時（決まっていなければ null）。 */
  readonly endAt!: Date | null;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<MaintenanceNoticeVo, never>) {
    assign(this, fields);
  }
}
