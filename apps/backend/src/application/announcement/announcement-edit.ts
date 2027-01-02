/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AdminAnnouncementVo } from '../../domain/announcement/valueobject/admin-announcement-vo';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
import type { ContentImageService } from '../image/content-image-service';
import type { AnnouncementService } from './announcement-service';
import type { AnnouncementEditDto } from './dto/announcement-edit-dto';

/**
 * お知らせを更新する UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementEdit {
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
   * お知らせを更新し、新しい版として改定履歴に残します（公開しないなら下書きに戻す）。
   *
   * @param dto - 入力の DTO
   * @returns 更新したお知らせ
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws NotFoundError お知らせが無いとき
   * @throws ValidationError 本文に使えない要素がある・公開期間が正しくないとき
   * @throws ConflictError ほかの人が先に更新したとき（version_conflict）
   * @throws BusinessRuleError 本文の画像が無い・受け付けられないとき（image_not_found）
   */
  async execute(dto: AnnouncementEditDto): Promise<AdminAnnouncementVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'operator');
    const now = this.service.now();
    const current = await this.service.findById(dto.id);
    const checked = this.service.contentOf(dto, current, now);
    const body = await this.images.store(checked.body);
    const { announcement, before } = await this.transactions.run(async () => {
      const target = await this.service.findById(dto.id);
      const previous = { body: target.body, status: target.statusAt(now) };
      target.revise({ ...this.service.contentOf(dto, target, now), body }, operator.requiredId, dto.version, now);
      await this.service.save(target, dto.version);
      return { announcement: target, before: previous };
    });
    // 公開中・公開終了から下書き・公開予定に戻したら、公開の場所に写した画像を消す（公開前の画像は公開しない）
    const wasPublic = ['published', 'ended'].includes(before.status);
    if (wasPublic && ['draft', 'scheduled'].includes(announcement.statusAt(now))) {
      await this.images.withdraw(before.body, announcement.requiredId, now);
    }
    this.service.logger.info('announcement_updated', {
      announcement_id: announcement.requiredId,
      revision: announcement.revision,
      operator_id: operator.requiredId,
    });
    const [vo] = await this.service.toVos([announcement], now);
    return new AdminAnnouncementVo({ ...vo!, body: await this.images.forAdmin(vo!.body) });
  }
}
