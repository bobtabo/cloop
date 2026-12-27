/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * アイテムの削除の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemDeleteDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param itemId - アイテム ID
   * @param version - 更新前のバージョン（楽観排他ロック）
   */
  constructor(
    readonly userId: number,
    readonly itemId: number,
    readonly version: number,
  ) {}
}
