/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AccountAlreadyExistsError } from '../../domain/user/account-already-exists-error';
import type { ProviderLinkVo } from '../../domain/user/valueobject/provider-link-vo';
import type { UserProviderAddDto } from './dto/user-provider-add-dto';
import type { UserService } from './user-service';

/**
 * 認証プロバイダーを追加する UseCase クラスです。
 * 追加するプロバイダーでの認証を再認証とみなします。
 * - このユーザーに紐付き済み：何もせず成功します
 * - 別のユーザーに紐付いている・同じ種類のプロバイダーがある：409 にします
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserProviderAdd {
  /**
   * コンストラクタです。
   *
   * @param service - ユーザーの Service
   */
  constructor(private readonly service: UserService) {}

  /**
   * 認証プロバイダーを追加します。
   *
   * @param dto - 入力の DTO
   * @returns 追加したプロバイダーの連携の状態
   * @throws ConflictError 別のユーザーに紐付いている・同じ種類のプロバイダーがあるとき
   */
  async execute(dto: UserProviderAddDto): Promise<ProviderLinkVo> {
    if ((await this.service.assertLinkable(dto.userId, dto.identity)) === 'linkable') {
      try {
        await this.service.link(dto.userId, dto.identity);
        this.service.logger.info('provider_linked', { user_id: dto.userId, provider: dto.identity.provider });
      } catch (error) {
        if (!(error instanceof AccountAlreadyExistsError)) throw error;
        // 同時に追加された：もう一度確かめ、どちらの制約に当たったかで返す
        if ((await this.service.assertLinkable(dto.userId, dto.identity)) === 'linkable') throw error;
      }
    }
    const links = this.service.toLinkVos(await this.service.findUserProviders(dto.userId), dto.loginProvider);
    return links.find((link) => link.provider === dto.identity.provider)!;
  }
}
