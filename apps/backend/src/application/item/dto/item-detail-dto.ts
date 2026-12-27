/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * アイテムの詳細の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemDetailDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param itemId - アイテム ID
   */
  constructor(
    readonly userId: number,
    readonly itemId: number,
  ) {}
}
