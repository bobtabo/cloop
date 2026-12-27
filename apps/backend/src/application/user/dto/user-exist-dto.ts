/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * ユーザーがいるかの確認の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserExistDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   */
  constructor(readonly userId: number) {}
}
