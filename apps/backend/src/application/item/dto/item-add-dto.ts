/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemAttributes } from '../../../domain/item/entity/item';

/**
 * アイテムの一括登録の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemAddDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param items - 登録するアイテムの属性と画像のキー
   */
  constructor(
    readonly userId: number,
    /** 登録するアイテム（属性と、一時領域の画像のキー）。 */
    readonly items: readonly (ItemAttributes & { imageKeys: readonly string[] })[],
  ) {}
}
