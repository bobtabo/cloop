/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { AnnouncementStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { Announcement } from '../entity/announcement';

/**
 * 管理サイトに出すお知らせの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminAnnouncementVo {
  readonly id!: number;
  readonly title!: string;
  readonly body!: components['schemas']['RichText'];
  readonly status!: AnnouncementStatus;
  readonly publishStartAt!: Date | null;
  readonly publishEndAt!: Date | null;
  readonly revision!: number;
  /** 最後に更新した管理サイトのアカウントの名前。 */
  readonly updatedBy!: string;
  readonly updatedAt!: Date;
  readonly version!: number;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<AdminAnnouncementVo, never>) {
    assign(this, fields);
  }

  /**
   * お知らせから、今の状態で作ります。
   *
   * @param announcement - お知らせ
   * @param now - 現在の日時
   * @param updatedBy - 最後に更新した管理サイトのアカウントの名前
   * @returns 値オブジェクト
   */
  static of(announcement: Announcement, now: Date, updatedBy: string): AdminAnnouncementVo {
    return new AdminAnnouncementVo({
      ...announcement,
      id: announcement.requiredId,
      status: announcement.statusAt(now),
      updatedBy,
    });
  }
}
