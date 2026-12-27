/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ProviderLinkVo } from '../../domain/user/valueobject/provider-link-vo';
import type { UserProviderListDto } from './dto/user-provider-list-dto';
import type { UserService } from './user-service';

/**
 * 認証プロバイダーの連携の状態（マイページ）を返す UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserProviderList {
  /**
   * コンストラクタです。
   *
   * @param service - ユーザーの Service
   */
  constructor(private readonly service: UserService) {}

  /**
   * 認証プロバイダーの連携の状態を返します。
   *
   * @param dto - 入力の DTO
   * @returns すべての種類の連携の状態
   * @throws UnauthenticatedError ユーザーがいないとき
   */
  async execute(dto: UserProviderListDto): Promise<ProviderLinkVo[]> {
    return this.service.toLinkVos(await this.service.findUserProviders(dto.userId), dto.loginProvider);
  }
}
