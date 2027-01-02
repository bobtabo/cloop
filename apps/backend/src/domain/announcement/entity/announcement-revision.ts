/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

import { assign } from '../../../support/mappers/assign';

/** お知らせの改定履歴の列（announcement_revisions）。 */
export type AnnouncementRevisionFields = {
  /** 未登録は null。 */
  id: number | null;
  announcementId: number;
  revision: number;
  title: string;
  body: components['schemas']['RichText'];
  publishStartAt: Date | null;
  publishEndAt: Date | null;
  /** その版を保存した管理サイトのアカウントの ID。 */
  staffId: number;
  /** その版を保存した日時。 */
  createdAt: Date;
};

/**
 * お知らせの改定履歴（announcement_revisions の 1 行）のエンティティクラスです。
 * 登録・更新のたびに、その版の内容を残し、あとから変えません。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementRevision {
  id!: number | null;
  announcementId!: number;
  revision!: number;
  title!: string;
  body!: components['schemas']['RichText'];
  publishStartAt!: Date | null;
  publishEndAt!: Date | null;
  staffId!: number;
  createdAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: AnnouncementRevisionFields) {
    assign(this, fields);
  }
}
