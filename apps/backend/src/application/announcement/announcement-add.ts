/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Announcement } from '../../domain/announcement/entity/announcement';
import { AdminAnnouncementVo } from '../../domain/announcement/valueobject/admin-announcement-vo';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
import type { ContentImageService } from '../image/content-image-service';
import type { AnnouncementService } from './announcement-service';
import type { AnnouncementAddDto } from './dto/announcement-add-dto';

/**
 * お知らせを登録する UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementAdd {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - お知らせの Service
   * @param images - 本文の画像の Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: AnnouncementService,
    private readonly images: ContentImageService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * お知らせを第 1 版として登録し、公開するなら公開期間を決めます（下書きなら公開しない）。
   *
   * @param dto - 入力の DTO
   * @returns 登録したお知らせ
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws ValidationError 本文に使えない要素がある・公開期間が正しくないとき
   * @throws BusinessRuleError 本文の画像が無い・受け付けられないとき（image_not_found）
   */
  async execute(dto: AnnouncementAddDto): Promise<AdminAnnouncementVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'operator');
    const now = this.service.now();
    const checked = this.service.contentOf(dto, null, now);
    const content = { ...checked, body: await this.images.store(checked.body) };
    const created = await this.transactions.run(() =>
      this.service.create(Announcement.create(content, operator.requiredId, now)),
    );
    this.service.logger.info('announcement_created', {
      announcement_id: created.requiredId,
      operator_id: operator.requiredId,
    });
    const [vo] = await this.service.toVos([created], now);
    return new AdminAnnouncementVo({ ...vo!, body: await this.images.forAdmin(vo!.body) });
  }
}
