/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AnnouncementRevisionCondition } from '../condition/announcement-revision-condition';
import type { AnnouncementRevision } from '../entity/announcement-revision';

/**
 * お知らせの改定履歴（announcement_revisions）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface AnnouncementRevisionRepository {
  /**
   * 条件に合う改定履歴を、版の新しい順に取得します。
   *
   * @param condition - 検索条件
   * @returns 改定履歴の一覧
   */
  findByCondition(condition: AnnouncementRevisionCondition): Promise<AnnouncementRevision[]>;

  /**
   * 改定履歴を登録します。
   *
   * @param revision - 登録する改定履歴
   */
  create(revision: AnnouncementRevision): Promise<void>;
}
