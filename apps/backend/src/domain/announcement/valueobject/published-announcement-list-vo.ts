/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { PublishedAnnouncementVo } from './published-announcement-vo';

/**
 * 公開中のお知らせの一覧の 1 ページの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PublishedAnnouncementListVo {
  /** そのページのお知らせ（公開開始の新しい順）。 */
  readonly announcements!: readonly PublishedAnnouncementVo[];
  readonly total!: number;
  readonly page!: number;
  readonly limit!: number;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<PublishedAnnouncementListVo, never>) {
    assign(this, fields);
  }
}
