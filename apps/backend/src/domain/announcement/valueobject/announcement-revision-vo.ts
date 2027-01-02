/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';

/**
 * 管理サイトに出すお知らせの版（改定履歴）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementRevisionVo {
  readonly revision!: number;
  readonly title!: string;
  /** その版を保存した管理サイトのアカウントの名前。 */
  readonly updatedBy!: string;
  /** その版を保存した日時。 */
  readonly updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<AnnouncementRevisionVo, never>) {
    assign(this, fields);
  }
}
