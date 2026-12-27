/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

import type { SocialIdentity } from '../../../domain/user/valueobject/social-identity';

/**
 * 認証プロバイダーの追加の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserProviderAddDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param loginProvider - ログインに使った認証プロバイダー
   * @param identity - 追加するプロバイダーで認証した本人の情報
   */
  constructor(
    readonly userId: number,
    /** いまのログイン状態のプロバイダー。 */
    readonly loginProvider: Provider,
    /** 追加するプロバイダーで検証したソーシャルログインの結果。 */
    readonly identity: SocialIdentity,
  ) {}
}
