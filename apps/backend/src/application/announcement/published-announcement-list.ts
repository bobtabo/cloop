/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AnnouncementCondition } from '../../domain/announcement/condition/announcement-condition';
import { PublishedAnnouncementListVo } from '../../domain/announcement/valueobject/published-announcement-list-vo';
import type { AnnouncementService } from './announcement-service';
import type { PublishedAnnouncementListDto } from './dto/published-announcement-list-dto';

/**
 * 公開中のお知らせの一覧（スマホアプリの利用者向け）の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PublishedAnnouncementList {
  /**
   * コンストラクタです。
   *
   * @param service - お知らせの Service
   */
  constructor(private readonly service: AnnouncementService) {}

  /**
   * いま公開中のお知らせの 1 ページを、公開開始の新しい順に返します。
   *
   * @param dto - 入力の DTO
   * @returns 公開中のお知らせの一覧の 1 ページ
   */
  async execute(dto: PublishedAnnouncementListDto): Promise<PublishedAnnouncementListVo> {
    const { announcements, total } = await this.service.list(
      new AnnouncementCondition({
        status: 'published',
        at: this.service.now(),
        order: 'published',
        limit: dto.limit,
        page: dto.page,
      }),
    );
    return new PublishedAnnouncementListVo({
      announcements: announcements.map((announcement) => this.service.toPublishedVo(announcement)),
      total,
      page: dto.page,
      limit: dto.limit,
    });
  }
}
