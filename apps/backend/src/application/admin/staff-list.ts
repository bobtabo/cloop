/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StaffCondition } from '../../domain/admin/condition/staff-condition';
import { StaffListVo } from '../../domain/admin/valueobject/staff-list-vo';
import type { AdminService } from './admin-service';
import type { StaffListDto } from './dto/staff-list-dto';

/**
 * 管理サイトのアカウントの一覧の UseCase クラスです（Administrator だけ）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffList {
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
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否されたとき
   * @throws InsufficientRoleError Administrator でないとき
   */
  async execute(dto: StaffListDto): Promise<StaffListVo> {
    await this.service.requireRole(dto.accountId, 'administrator');
    const condition = new StaffCondition({
      ...(dto.status === null ? {} : { status: dto.status }),
      excludeDeleted: true,
      limit: dto.limit,
      page: dto.page,
    });
    const { accounts, total } = await this.service.list(condition);
    return new StaffListVo({ accounts, total, page: dto.page, limit: dto.limit });
  }
}
