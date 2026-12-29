/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AdminMeVo } from '../../domain/admin/valueobject/admin-me-vo';
import type { AdminService } from './admin-service';
import type { AdminMeDto } from './dto/admin-me-dto';

/**
 * ログイン中の管理者を返す UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminMe {
  /**
   * コンストラクタです。
   *
   * @param service - 管理者の Service
   */
  constructor(private readonly service: AdminService) {}

  /**
   * ログイン中の管理者を返します。
   *
   * @param dto - 入力の DTO
   * @returns ログイン中の管理者
   * @throws UnauthenticatedError 管理者が削除されていたとき
   */
  async execute(dto: AdminMeDto): Promise<AdminMeVo> {
    const admin = await this.service.findAdmin(dto.adminId);
    return new AdminMeVo(admin.displayName, admin.avatarUrl);
  }
}
