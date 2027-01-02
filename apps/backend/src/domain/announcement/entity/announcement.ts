/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { AnnouncementStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import { AnnouncementRevision } from './announcement-revision';

/** お知らせの列（announcements）。 */
export type AnnouncementFields = {
  /** 未登録は null。 */
  id: number | null;
  title: string;
  body: components['schemas']['RichText'];
  /** 下書きは null。 */
  publishStartAt: Date | null;
  /** 無期限は null。 */
  publishEndAt: Date | null;
  revision: number;
  createdStaffId: number;
  updatedStaffId: number;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

/** お知らせの登録・更新の内容（公開期間は、公開するときだけ）。 */
export type AnnouncementContent = Pick<AnnouncementFields, 'title' | 'body' | 'publishStartAt' | 'publishEndAt'>;

/**
 * お知らせ（announcements の 1 行、最新の版）のエンティティクラスです。
 * 状態は列に持たず、今の時刻と公開期間から決めます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class Announcement {
  id!: number | null;
  title!: string;
  body!: components['schemas']['RichText'];
  publishStartAt!: Date | null;
  publishEndAt!: Date | null;
  revision!: number;
  createdStaffId!: number;
  updatedStaffId!: number;
  version!: number;
  createdAt!: Date;
  updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: AnnouncementFields) {
    assign(this, fields);
  }

  /**
   * 登録するお知らせ（第 1 版）を作ります。
   *
   * @param content - 内容（下書きは公開開始日時を null にする）
   * @param staffId - 登録した管理サイトのアカウントの ID
   * @param now - 現在の日時
   * @returns お知らせ
   */
  static create(content: AnnouncementContent, staffId: number, now: Date): Announcement {
    return new Announcement({
      ...content,
      id: null,
      revision: 1,
      createdStaffId: staffId,
      updatedStaffId: staffId,
      version: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  /**
   * 登録済みの ID を返します。
   *
   * @returns お知らせの ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録のお知らせです');
    return this.id;
  }

  /**
   * 今の状態を返します。
   *
   * @param now - 現在の日時
   * @returns 状態（下書き・公開予定・公開中・公開終了）
   */
  statusAt(now: Date): AnnouncementStatus {
    if (this.publishStartAt === null) return 'draft';
    if (this.publishStartAt.getTime() > now.getTime()) return 'scheduled';
    if (this.publishEndAt !== null && this.publishEndAt.getTime() <= now.getTime()) return 'ended';
    return 'published';
  }

  /**
   * 内容を変え、次の版にします。
   *
   * @param content - 新しい内容（下書きに戻すときは公開開始日時を null にする）
   * @param staffId - 更新した管理サイトのアカウントの ID
   * @param version - 読んだときのバージョン（保存すると 1 増える）
   * @param now - 現在の日時
   */
  revise(content: AnnouncementContent, staffId: number, version: number, now: Date): void {
    assign(this, {
      ...content,
      revision: this.revision + 1,
      updatedStaffId: staffId,
      version: version + 1,
      updatedAt: now,
    });
  }

  /**
   * 今の版の改定履歴を作ります。
   *
   * @returns 改定履歴
   */
  toRevision(): AnnouncementRevision {
    return new AnnouncementRevision({
      ...this,
      id: null,
      announcementId: this.requiredId,
      staffId: this.updatedStaffId,
      createdAt: this.updatedAt,
    });
  }
}
