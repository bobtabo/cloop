/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SocialIdentity } from '../../../domain/user/valueobject/social-identity';

/**
 * ログインするユーザーの特定・登録の入力（検証したソーシャルログインの結果）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserLoginDto {
  /**
   * コンストラクタです。
   *
   * @param identity - ソーシャルログインの本人の情報
   */
  constructor(readonly identity: SocialIdentity) {}
}
