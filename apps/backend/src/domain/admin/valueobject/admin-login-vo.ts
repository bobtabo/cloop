/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminMeVo } from './admin-me-vo';

/**
 * 管理者のログインの結果の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminLoginVo {
  /**
   * コンストラクタです。
   *
   * @param adminId - 管理者 ID
   * @param me - ログインした管理者
   */
  constructor(
    readonly adminId: number,
    readonly me: AdminMeVo,
  ) {}
}
