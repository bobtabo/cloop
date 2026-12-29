/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 管理者のログイン状態のクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminSession {
  /**
   * コンストラクタです。
   *
   * @param adminId - 管理者 ID
   * @param token - セッションのトークン
   */
  constructor(
    readonly adminId: number,
    readonly token: string,
  ) {}
}
