/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ManagementAccountMeVo } from '../../domain/admin/valueobject/management-account-me-vo';
import type { AdminService } from './admin-service';
import type { AdminMeDto } from './dto/admin-me-dto';

/**
 * ログイン中のアカウントを返す UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminMe {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   */
  constructor(private readonly service: AdminService) {}

  /**
   * ログイン中のアカウントを返します。
   *
   * @param dto - 入力の DTO
   * @returns ログイン中のアカウント
   * @throws UnauthenticatedError アカウントが無い・拒否・停止されたとき
   */
  async execute(dto: AdminMeDto): Promise<ManagementAccountMeVo> {
    return ManagementAccountMeVo.of(await this.service.findLoginAccount(dto.accountId));
  }
}
