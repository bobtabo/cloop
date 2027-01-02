/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PublishedAnnouncementVo } from '../../domain/announcement/valueobject/published-announcement-vo';
import { NotFoundError } from '../../errors/not-found-error';
import type { ContentImageService } from '../image/content-image-service';
import type { AnnouncementService } from './announcement-service';
import type { PublishedAnnouncementTargetDto } from './dto/published-announcement-target-dto';

/**
 * 公開中のお知らせの詳細（スマホアプリの利用者向け）の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PublishedAnnouncementDetail {
  /**
   * コンストラクタです。
   *
   * @param service - お知らせの Service
   * @param images - 本文の画像の Service
   */
  constructor(
    private readonly service: AnnouncementService,
    private readonly images: ContentImageService,
  ) {}

  /**
   * いま公開中のお知らせの内容を返します。
   *
   * @param dto - 入力の DTO
   * @returns 公開中のお知らせ
   * @throws NotFoundError お知らせが無い・公開中でない（下書き・公開予定・公開終了）とき
   */
  async execute(dto: PublishedAnnouncementTargetDto): Promise<PublishedAnnouncementVo> {
    const announcement = await this.service.findById(dto.id);
    // 公開中でないものは、あることも知らせない
    if (announcement.statusAt(this.service.now()) !== 'published') throw new NotFoundError();
    const vo = this.service.toPublishedVo(announcement);
    return new PublishedAnnouncementVo({ ...vo, body: await this.images.forPublic(vo.body) });
  }
}
