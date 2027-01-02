/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminAnnouncementVo } from '../../domain/announcement/valueobject/admin-announcement-vo';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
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
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: AnnouncementService,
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
   */
  async execute(dto: AnnouncementEditDto): Promise<AdminAnnouncementVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'operator');
    const now = this.service.now();
    const announcement = await this.transactions.run(async () => {
      const target = await this.service.findById(dto.id);
      target.revise(this.service.contentOf(dto, target, now), operator.requiredId, dto.version, now);
      await this.service.save(target, dto.version);
      return target;
    });
    this.service.logger.info('announcement_updated', {
      announcement_id: announcement.requiredId,
      revision: announcement.revision,
      operator_id: operator.requiredId,
    });
    const [vo] = await this.service.toVos([announcement], now);
    return vo!;
  }
}
