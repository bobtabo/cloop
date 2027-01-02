/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AnnouncementStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { AnnouncementFields } from '../entity/announcement';

/**
 * お知らせ（announcements）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 * 状態の絞り込み（`status` と、状態を決める日時の `at`）・並び順（`order`）と、一覧のページ（`limit`・`page`）も持ちます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementCondition {
  readonly id: number | null = null;
  readonly title: string | null = null;
  readonly body: AnnouncementFields['body'] | null = null;
  readonly publishStartAt: Date | null = null;
  readonly publishEndAt: Date | null = null;
  readonly revision: number | null = null;
  readonly createdStaffId: number | null = null;
  readonly updatedStaffId: number | null = null;
  readonly version: number | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;
  /** この状態のものだけ（`at` の日時で決める）。 */
  readonly status: AnnouncementStatus | null = null;
  /** 状態を決める日時。 */
  readonly at: Date | null = null;
  /** 並び順（`updated` は更新の新しい順、`published` は公開開始の新しい順）。 */
  readonly order: 'updated' | 'published' = 'updated';
  /** 1 ページの件数（null はすべて）。 */
  readonly limit: number | null = null;
  /** ページ番号（1 から）。 */
  readonly page: number | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(
    fields: Partial<
      AnnouncementFields & {
        status: AnnouncementStatus;
        at: Date;
        order: 'updated' | 'published';
        limit: number;
        page: number;
      }
    > = {},
  ) {
    assign(this, fields);
  }
}
