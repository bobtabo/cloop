/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AnnouncementCondition } from '../../domain/announcement/condition/announcement-condition';
import { AdminAnnouncementListVo } from '../../domain/announcement/valueobject/admin-announcement-list-vo';
import type { AdminService } from '../admin/admin-service';
import type { AnnouncementService } from './announcement-service';
import type { AnnouncementListDto } from './dto/announcement-list-dto';

/**
 * 管理サイトのお知らせの一覧の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementList {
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
   * お知らせの 1 ページ（更新の新しい順）と、公開の状態ごとの件数を返します。
   *
   * @param dto - 入力の DTO
   * @returns お知らせの一覧の 1 ページ
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   */
  async execute(dto: AnnouncementListDto): Promise<AdminAnnouncementListVo> {
    await this.admin.requireRole(dto.accountId, 'operator');
    const now = this.service.now();
    const condition = new AnnouncementCondition({
      ...(dto.status === null ? {} : { status: dto.status, at: now }),
      limit: dto.limit,
      page: dto.page,
    });
    const [{ announcements, total }, counts] = await Promise.all([
      this.service.list(condition),
      this.service.counts(now),
    ]);
    return new AdminAnnouncementListVo({
      announcements: await this.service.toVos(announcements, now),
      counts,
      total,
      page: dto.page,
      limit: dto.limit,
    });
  }
}
