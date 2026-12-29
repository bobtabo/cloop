/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * ログイン中の管理者の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminMeVo {
  /**
   * コンストラクタです。
   *
   * @param name - 管理者の名前
   * @param avatarUrl - アバター画像の URL
   */
  constructor(
    readonly name: string,
    readonly avatarUrl: string | null,
  ) {}
}
