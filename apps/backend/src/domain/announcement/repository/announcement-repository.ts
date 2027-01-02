/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AnnouncementCondition } from '../condition/announcement-condition';
import type { Announcement } from '../entity/announcement';

/**
 * お知らせ（announcements）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface AnnouncementRepository {
  /**
   * お知らせを 1 件取得します。
   *
   * @param condition - 検索条件
   * @returns お知らせ。
   * 無ければ null
   */
  findById(condition: AnnouncementCondition): Promise<Announcement | null>;

  /**
   * 条件に合うお知らせを、`order` の順に取得します（`limit`・`page` があれば、そのページだけ）。
   *
   * @param condition - 検索条件
   * @returns お知らせの一覧
   */
  findByCondition(condition: AnnouncementCondition): Promise<Announcement[]>;

  /**
   * 条件に合うお知らせの件数を返します（`limit`・`page` は使いません）。
   *
   * @param condition - 検索条件
   * @returns 件数
   */
  countByCondition(condition: AnnouncementCondition): Promise<number>;

  /**
   * お知らせを登録します。
   *
   * @param announcement - 登録するお知らせ
   * @returns ID の入ったお知らせ
   */
  create(announcement: Announcement): Promise<Announcement>;

  /**
   * お知らせを更新します（楽観排他ロック）。
   *
   * @param announcement - 更新するお知らせ
   * @param version - 読んだときのバージョン
   * @throws ConflictError バージョンが違うとき（version_conflict）
   * @throws NotFoundError お知らせが無いとき
   */
  update(announcement: Announcement, version: number): Promise<void>;
}
