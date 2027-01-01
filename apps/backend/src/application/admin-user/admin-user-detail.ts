/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminUserVo } from '../../domain/user/valueobject/admin-user-vo';
import type { AdminService } from '../admin/admin-service';
import type { AdminUserService } from './admin-user-service';
import type { AdminUserTargetDto } from './dto/admin-user-target-dto';

/**
 * 管理サイトの利用者の詳細の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserDetail {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - 管理サイトのユーザー管理の Service
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: AdminUserService,
  ) {}

  /**
   * 利用者の連携・利用設定・利用停止の記録を返します（クローゼット・着用履歴の内容は返さない）。
   *
   * @param dto - 入力の DTO
   * @returns 利用者の詳細
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws NotFoundError 利用者がいないとき
   */
  async execute(dto: AdminUserTargetDto): Promise<AdminUserVo> {
    await this.admin.requireRole(dto.accountId, 'operator');
    return this.service.toDetailVo(await this.service.findUser(dto.id));
  }
}
