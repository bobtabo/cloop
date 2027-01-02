/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AnnouncementRevisionVo } from '../../domain/announcement/valueobject/announcement-revision-vo';
import type { AdminService } from '../admin/admin-service';
import type { AnnouncementService } from './announcement-service';
import type { AnnouncementTargetDto } from './dto/announcement-target-dto';

/**
 * お知らせの改定履歴の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementRevisionList {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - お知らせの Service
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: AnnouncementService,
  ) {}

  /**
   * お知らせの版を、新しい順に返します（本文は含めない）。
   *
   * @param dto - 入力の DTO
   * @returns 改定履歴
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws NotFoundError お知らせが無いとき
   */
  async execute(dto: AnnouncementTargetDto): Promise<AnnouncementRevisionVo[]> {
    await this.admin.requireRole(dto.accountId, 'operator');
    const announcement = await this.service.findById(dto.id);
    return this.service.toRevisionVos(await this.service.revisions(announcement.requiredId));
  }
}
