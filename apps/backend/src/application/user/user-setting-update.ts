/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { NotFoundError } from '../../support/errors/not-found-error';
import type { UserSettingUpdateDto } from './dto/user-setting-update-dto';
import { type UserService, userGone } from './user-service';

/**
 * 利用設定を保存する UseCase クラスです（楽観排他ロック。version の違いは 409）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserSettingUpdate {
  /**
   * コンストラクタです。
   *
   * @param service - ユーザーの Service
   */
  constructor(private readonly service: UserService) {}

  /**
   * 利用設定を保存します。
   *
   * @param dto - 入力の DTO
   * @throws ConflictError version が違うとき
   * @throws UnauthenticatedError ユーザーがいないとき
   */
  async execute(dto: UserSettingUpdateDto): Promise<void> {
    const setting = await this.service.findSetting(dto.userId);
    setting.change(dto.change, this.service.now());
    try {
      await this.service.updateSetting(setting, dto.version);
    } catch (error) {
      // 読んだ後に退会した
      if (error instanceof NotFoundError) throw userGone();
      throw error;
    }
  }
}
