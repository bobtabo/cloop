/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SocialIdentity } from '../../../domain/user/valueobject/social-identity';

/**
 * 退会の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserDeleteDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param identity - 再認証したソーシャルログインの本人の情報
   * @param requestId - リクエスト ID（後片付けのログに引き継ぐ）
   */
  constructor(
    readonly userId: number,
    /** 再認証で検証したソーシャルログインの結果。 */
    readonly identity: SocialIdentity,
    readonly requestId?: string,
  ) {}
}
