/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * ログイン中の管理者の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminMeDto {
  /**
   * コンストラクタです。
   *
   * @param adminId - 管理者 ID
   */
  constructor(readonly adminId: number) {}
}
