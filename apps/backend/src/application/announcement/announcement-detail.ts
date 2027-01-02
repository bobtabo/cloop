/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AdminAnnouncementVo } from '../../domain/announcement/valueobject/admin-announcement-vo';
import type { AdminService } from '../admin/admin-service';
import type { ContentImageService } from '../image/content-image-service';
import type { AnnouncementService } from './announcement-service';
import type { AnnouncementTargetDto } from './dto/announcement-target-dto';

/**
 * 管理サイトのお知らせの詳細の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementDetail {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - お知らせの Service
   * @param images - 本文の画像の Service
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: AnnouncementService,
    private readonly images: ContentImageService,
  ) {}

  /**
   * お知らせの最新の版を返します。
   *
   * @param dto - 入力の DTO
   * @returns お知らせ
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws NotFoundError お知らせが無いとき
   */
  async execute(dto: AnnouncementTargetDto): Promise<AdminAnnouncementVo> {
    await this.admin.requireRole(dto.accountId, 'operator');
    const [vo] = await this.service.toVos([await this.service.findById(dto.id)], this.service.now());
    return new AdminAnnouncementVo({ ...vo!, body: await this.images.forAdmin(vo!.body) });
  }
}
