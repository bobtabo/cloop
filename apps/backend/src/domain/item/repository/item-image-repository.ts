/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemImageCondition } from '../condition/item-image-condition';
import type { ItemImage } from '../entity/item-image';

/**
 * アイテムの画像（item_images）の Repository インターフェースです。
 * アイテムの持ち主の確認は、呼ぶ側がアイテムで行います。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ItemImageRepository {
  /**
   * 条件に合う画像を、アイテムごとの表示順で検索します。
   *
   * @param condition - 検索条件
   * @returns 画像のエンティティの一覧
   */
  findByCondition(condition: ItemImageCondition): Promise<ItemImage[]>;
  /**
   * 条件に合うアイテムごとの代表画像（表示順が最初の画像）を検索します。
   * 画像の無いアイテムは含めません。
   *
   * @param condition - 検索条件
   * @returns 代表画像のエンティティの一覧
   */
  findRepresentatives(condition: ItemImageCondition): Promise<ItemImage[]>;
  /**
   * 画像を登録します（トランザクションの中で呼びます）。
   *
   * @param images - 登録する画像
   */
  create(images: readonly ItemImage[]): Promise<void>;
  /**
   * 条件に合う画像を削除します。
   *
   * @param condition - 検索条件
   */
  deleteByCondition(condition: ItemImageCondition): Promise<void>;
  /**
   * 同じアイテムの画像の表示順を付け直します（表示順の一意の制約に当たらないように並べ替えます）。
   *
   * @param images - 新しい表示順を入れた画像
   */
  updateSortOrders(images: readonly ItemImage[]): Promise<void>;
}
