/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemCondition } from '../condition/item-condition';
import type { Item } from '../entity/item';

/**
 * アイテム（items）の Repository インターフェースです。
 *
 * 呼ぶ側はユーザー ID で絞り、ほかのユーザーの・論理削除済みのアイテムは「無い」と同じに扱います（#29）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ItemRepository {
  /**
   * アイテムを 1 件取得します。
   *
   * @param condition - 検索条件
   * @returns アイテムのエンティティ。無ければ null
   */
  findById(condition: ItemCondition): Promise<Item | null>;
  /**
   * 条件に合うアイテムを、条件の並び順で検索します。
   *
   * limit があれば limit + 1 件まで返します（次のページがあるかの判定に使います）。
   * 最終着用日の並び替えは、着用履歴を副問い合わせで参照します。
   *
   * @param condition - 検索条件
   * @returns アイテムのエンティティの一覧
   */
  findByCondition(condition: ItemCondition): Promise<Item[]>;
  /**
   * アイテムを登録します（トランザクションの中で呼びます）。
   *
   * @param item - 登録するアイテム
   * @returns ID を入れたアイテム
   */
  create(item: Item): Promise<Item>;
  /**
   * 属性・論理削除を、楽観排他ロックで保存します（version を 1 つ上げます）。
   *
   * @param item - 保存するアイテム
   * @param version - 更新前のバージョン（楽観排他ロック）
   * @throws NotFoundError アイテムが無いとき
   * @throws ConflictError version が違うとき
   */
  update(item: Item, version: number): Promise<void>;
  /**
   * お気に入りだけを保存します（version は確かめも上げもしません）。
   *
   * @param item - 保存するアイテム
   */
  updateFavorite(item: Item): Promise<void>;
}
