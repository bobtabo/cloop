/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { UserMeVo } from '../../domain/user/valueobject/user-me-vo';
import type { UserMeDto } from './dto/user-me-dto';
import type { UserService } from './user-service';

/**
 * ログイン中のユーザー（マイページ上部）を返す UseCase クラスです。
 * アバターは、ログイン中のプロバイダーの連携のものです（解除済み・未設定・Amazon は null、ほかのプロバイダーのもので代用しません）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserMe {
  /**
   * コンストラクタです。
   *
   * @param service - ユーザーの Service
   */
  constructor(private readonly service: UserService) {}

  /**
   * ログイン中のユーザーを返します。
   *
   * @param dto - 入力の DTO
   * @returns ログイン中のユーザー
   * @throws UnauthenticatedError ユーザーがいないとき
   */
  async execute(dto: UserMeDto): Promise<UserMeVo> {
    const [links, user] = await Promise.all([
      this.service.findUserProviders(dto.userId),
      this.service.findUser(dto.userId),
    ]);
    const link = links.find((l) => l.provider === dto.loginProvider);
    return new UserMeVo(dto.loginProvider, link?.avatarUrl ?? null, user.status);
  }
}
