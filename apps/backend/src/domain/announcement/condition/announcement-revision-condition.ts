/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { AnnouncementRevisionFields } from '../entity/announcement-revision';

/**
 * お知らせの改定履歴（announcement_revisions）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementRevisionCondition {
  readonly id: number | null = null;
  readonly announcementId: number | null = null;
  readonly revision: number | null = null;
  readonly title: string | null = null;
  readonly body: AnnouncementRevisionFields['body'] | null = null;
  readonly publishStartAt: Date | null = null;
  readonly publishEndAt: Date | null = null;
  readonly staffId: number | null = null;
  readonly createdAt: Date | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<AnnouncementRevisionFields> = {}) {
    assign(this, fields);
  }
}
