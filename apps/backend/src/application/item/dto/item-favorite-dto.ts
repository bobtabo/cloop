/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * お気に入りの登録・解除の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemFavoriteDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param itemId - アイテム ID
   * @param isFavorite - お気に入りにするか
   */
  constructor(
    readonly userId: number,
    readonly itemId: number,
    readonly isFavorite: boolean,
  ) {}
}
