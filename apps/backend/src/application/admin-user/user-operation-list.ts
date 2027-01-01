/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { UserOperationCondition } from '../../domain/user/condition/user-operation-condition';
import { UserOperationListVo } from '../../domain/user/valueobject/user-operation-list-vo';
import type { AdminService } from '../admin/admin-service';
import type { AdminUserService } from './admin-user-service';
import type { UserOperationListDto } from './dto/user-operation-list-dto';

/**
 * 利用者への操作の履歴の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserOperationList {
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
   * 利用者への操作の記録の 1 ページを、新しい順に返します。
   *
   * @param dto - 入力の DTO
   * @returns 操作の履歴の 1 ページ
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws NotFoundError 利用者がいないとき
   */
  async execute(dto: UserOperationListDto): Promise<UserOperationListVo> {
    await this.admin.requireRole(dto.accountId, 'operator');
    const user = await this.service.findUser(dto.id);
    const { operations, total } = await this.service.listOperations(
      new UserOperationCondition({ userId: user.requiredId, limit: dto.limit, page: dto.page }),
    );
    return new UserOperationListVo({ operations, total, page: dto.page, limit: dto.limit });
  }
}
