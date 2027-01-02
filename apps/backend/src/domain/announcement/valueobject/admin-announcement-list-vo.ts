/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AnnouncementStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { AdminAnnouncementVo } from './admin-announcement-vo';

/**
 * 管理サイトのお知らせの一覧の 1 ページの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminAnnouncementListVo {
  /** そのページのお知らせ（更新の新しい順）。 */
  readonly announcements!: readonly AdminAnnouncementVo[];
  /** 公開の状態ごとの件数（`all` はすべて）。 */
  readonly counts!: Readonly<Record<'all' | AnnouncementStatus, number>>;
  readonly total!: number;
  readonly page!: number;
  readonly limit!: number;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<AdminAnnouncementListVo, never>) {
    assign(this, fields);
  }
}
