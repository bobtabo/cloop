/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 利用停止中でないかの確認の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserActiveCheckDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ログイン中のユーザー ID
   */
  constructor(readonly userId: number) {}
}
