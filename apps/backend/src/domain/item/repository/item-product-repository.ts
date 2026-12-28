/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemProductCondition } from '../condition/item-product-condition';
import type { ItemProduct } from '../entity/item-product';

/**
 * アイテムに紐付けた商品情報（item_products）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ItemProductRepository {
  /**
   * 商品情報を 1 件取得します。
   *
   * @param condition - 検索条件
   * @returns 商品情報のエンティティ。
   * 無ければ null
   */
  findById(condition: ItemProductCondition): Promise<ItemProduct | null>;
  /**
   * 商品情報を登録します（そのアイテムの商品情報があれば上書きします、1 アイテムに 1 つ）。
   *
   * @param product - 登録する商品情報
   */
  save(product: ItemProduct): Promise<void>;
  /**
   * 条件に合う商品情報を削除します。
   *
   * @param condition - 検索条件
   */
  deleteByCondition(condition: ItemProductCondition): Promise<void>;
}
