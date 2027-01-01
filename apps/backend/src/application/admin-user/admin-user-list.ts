/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { UserCondition } from '../../domain/user/condition/user-condition';
import { AdminUserListVo } from '../../domain/user/valueobject/admin-user-list-vo';
import type { AdminService } from '../admin/admin-service';
import type { AdminUserService } from './admin-user-service';
import type { AdminUserListDto } from './dto/admin-user-list-dto';

/**
 * 管理サイトの利用者の一覧の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserList {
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
   * キーワード・利用状態で絞った利用者の 1 ページと、利用状態ごとの件数を返します。
   *
   * @param dto - 入力の DTO
   * @returns 利用者の一覧の 1 ページ
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   */
  async execute(dto: AdminUserListDto): Promise<AdminUserListVo> {
    await this.admin.requireRole(dto.accountId, 'operator');
    const keyword = dto.keyword?.trim() || null;
    const condition = new UserCondition({
      ...(keyword === null ? {} : { keyword }),
      ...(dto.status === null ? {} : { status: dto.status }),
      limit: dto.limit,
      page: dto.page,
    });
    const [{ users, total }, counts] = await Promise.all([this.service.list(condition), this.service.counts(keyword)]);
    return new AdminUserListVo({
      users: await this.service.toVos(users),
      total,
      page: dto.page,
      limit: dto.limit,
      counts,
    });
  }
}
