/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { AdminAnnouncementListVo } from '../../domain/announcement/valueobject/admin-announcement-list-vo';
import type { AdminAnnouncementVo } from '../../domain/announcement/valueobject/admin-announcement-vo';
import type { AnnouncementRevisionVo } from '../../domain/announcement/valueobject/announcement-revision-vo';
import type { PublishedAnnouncementListVo } from '../../domain/announcement/valueobject/published-announcement-list-vo';
import type { PublishedAnnouncementVo } from '../../domain/announcement/valueobject/published-announcement-vo';
import { toSnakeCase } from '../../support/mappers/case';
import { PagerResponse } from './pager-response';

/**
 * お知らせの Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementResponse {
  /**
   * 管理サイトのお知らせを、API の形にします（本文は、Tiptap の JSON のまま返す）。
   *
   * @param vo - お知らせ
   * @returns 応答の本文
   */
  static admin(vo: AdminAnnouncementVo) {
    return { ...AnnouncementResponse.adminSummary(vo), body: vo.body };
  }

  /**
   * 管理サイトのお知らせ（本文を除く）を、API の形にします。
   *
   * @param vo - お知らせ
   * @returns 応答の本文
   */
  static adminSummary(vo: AdminAnnouncementVo) {
    const { body: _body, ...summary } = vo;
    return toSnakeCase(summary, { formatDate: toJstDateTime });
  }

  /**
   * 管理サイトのお知らせの一覧の 1 ページを、API の形にします。
   *
   * @param vo - お知らせの一覧の 1 ページ
   * @returns 応答の本文
   */
  static adminList(vo: AdminAnnouncementListVo) {
    return {
      data: vo.announcements.map((announcement) => AnnouncementResponse.adminSummary(announcement)),
      pager: PagerResponse.of(vo),
      counts: vo.counts,
    };
  }

  /**
   * お知らせの改定履歴を、API の形にします。
   *
   * @param vos - 改定履歴
   * @returns 応答の本文
   */
  static revisions(vos: readonly AnnouncementRevisionVo[]) {
    return { data: vos.map((vo) => toSnakeCase(vo, { formatDate: toJstDateTime })) };
  }

  /**
   * 公開中のお知らせを、API の形にします（本文は、Tiptap の JSON のまま返す）。
   *
   * @param vo - 公開中のお知らせ
   * @returns 応答の本文
   */
  static published(vo: PublishedAnnouncementVo) {
    return { ...AnnouncementResponse.publishedSummary(vo), body: vo.body };
  }

  /**
   * 公開中のお知らせ（本文を除く）を、API の形にします。
   *
   * @param vo - 公開中のお知らせ
   * @returns 応答の本文
   */
  static publishedSummary(vo: PublishedAnnouncementVo) {
    const { body: _body, ...summary } = vo;
    return toSnakeCase(summary, { formatDate: toJstDateTime });
  }

  /**
   * 公開中のお知らせの一覧の 1 ページを、API の形にします。
   *
   * @param vo - 公開中のお知らせの一覧の 1 ページ
   * @returns 応答の本文
   */
  static publishedList(vo: PublishedAnnouncementListVo) {
    return {
      data: vo.announcements.map((announcement) => AnnouncementResponse.publishedSummary(announcement)),
      pager: PagerResponse.of(vo),
    };
  }
}
