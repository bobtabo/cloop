/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ManagementAccountCondition } from '../../domain/admin/condition/management-account-condition';
import { ManagementAccountListVo } from '../../domain/admin/valueobject/management-account-list-vo';
import type { AdminService } from './admin-service';
import type { ManagementAccountListDto } from './dto/management-account-list-dto';

/**
 * 管理サイトのアカウントの一覧の UseCase クラスです（Administrator だけ）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountList {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   */
  constructor(private readonly service: AdminService) {}

  /**
   * アカウントを、登録の新しい順に 1 ページ返します。
   *
   * @param dto - 入力の DTO
   * @returns アカウントの一覧
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・停止されたとき
   * @throws InsufficientRoleError Administrator でないとき
   */
  async execute(dto: ManagementAccountListDto): Promise<ManagementAccountListVo> {
    await this.service.requireRole(dto.accountId, 'administrator');
    const condition = new ManagementAccountCondition({
      ...(dto.status === null ? {} : { status: dto.status }),
      limit: dto.limit,
      page: dto.page,
    });
    const { accounts, total } = await this.service.list(condition);
    return new ManagementAccountListVo({ accounts, total, page: dto.page, limit: dto.limit });
  }
}
