/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserSettingVo } from '../../domain/user/valueobject/user-setting-vo';
import type { UserSettingDetailDto } from './dto/user-setting-detail-dto';
import type { UserService } from './user-service';

/**
 * 利用設定を取得する UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserSettingDetail {
  /**
   * コンストラクタです。
   *
   * @param service - ユーザーの Service
   */
  constructor(private readonly service: UserService) {}

  /**
   * 利用設定を取得します。
   *
   * @param dto - 入力の DTO
   * @returns 利用設定
   * @throws UnauthenticatedError ユーザーがいないとき
   */
  async execute(dto: UserSettingDetailDto): Promise<UserSettingVo> {
    return this.service.toSettingVo(await this.service.findSetting(dto.userId));
  }
}
