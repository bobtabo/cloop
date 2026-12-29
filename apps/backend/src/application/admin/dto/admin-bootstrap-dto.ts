/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 最初の Administrator の登録の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminBootstrapDto {
  /**
   * コンストラクタです。
   *
   * @param email - Administrator にするアカウントのメールアドレス（1 回ログインしたアカウント）
   */
  constructor(readonly email: string) {}
}
