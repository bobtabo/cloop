/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccount } from '../entity/management-account';

/**
 * 管理サイトのログインの結果の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminLoginVo {
  /**
   * コンストラクタです。
   *
   * @param account - ログインしたアカウント
   * @param isNew - 初回ログインで登録したか
   */
  constructor(
    readonly account: ManagementAccount,
    readonly isNew: boolean,
  ) {}
}
