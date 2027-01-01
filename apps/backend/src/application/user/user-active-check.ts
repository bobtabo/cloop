/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AccountSuspendedError } from '../../errors/account-suspended-error';
import type { UserActiveCheckDto } from './dto/user-active-check-dto';
import type { UserService } from './user-service';

/**
 * ログイン中の利用者が、利用停止中でないかを確かめる UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserActiveCheck {
  /**
   * コンストラクタです。
   *
   * @param service - ユーザーの Service
   */
  constructor(private readonly service: UserService) {}

  /**
   * 利用停止中なら、API を使わせません。
   * 利用停止・停止解除をすぐに反映するため、リクエストごとに DB から読みます。
   *
   * @param dto - 入力の DTO
   * @throws AccountSuspendedError 利用停止中のとき
   */
  async execute(dto: UserActiveCheckDto): Promise<void> {
    if ((await this.service.findStatus(dto.userId)) === 'suspended') throw new AccountSuspendedError();
  }
}
