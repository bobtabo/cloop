/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserExistDto } from './dto/user-exist-dto';
import type { UserService } from './user-service';

/**
 * ユーザーがいるかを確かめる UseCase クラスです（いなければ退会済みとして 401）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserExist {
  /**
   * コンストラクタです。
   *
   * @param service - ユーザーの Service
   */
  constructor(private readonly service: UserService) {}

  /**
   * ユーザーがいるかを確かめます。
   *
   * @param dto - 入力の DTO
   * @throws UnauthenticatedError ユーザーがいないとき
   */
  async execute(dto: UserExistDto): Promise<void> {
    await this.service.findUser(dto.userId);
  }
}
