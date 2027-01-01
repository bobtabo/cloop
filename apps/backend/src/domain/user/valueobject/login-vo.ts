/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserStatus } from '@cloop/shared';

/**
 * ユーザーの特定・登録の結果の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class LoginVo {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param isNewUser - 新規登録したユーザーか
   * @param status - 利用状態
   */
  constructor(
    readonly userId: number,
    /** 初回登録なら true。 */
    readonly isNewUser: boolean,
    /** 利用停止中でもログインでき、アプリは利用停止中と表示する。 */
    readonly status: UserStatus,
  ) {}
}
