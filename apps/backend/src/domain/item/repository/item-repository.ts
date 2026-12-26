import type { ItemCondition } from '../condition/item-condition';
import type { Item } from '../entity/item';

/**
 * アイテム（items）のリポジトリ。
 * 呼ぶ側はユーザー ID で絞り、ほかのユーザーの・論理削除済みのアイテムは「無い」と同じに扱う（#29）。
 */
export interface ItemRepository {
  /** 1 件を特定して取る。 */
  findById(condition: ItemCondition): Promise<Item | null>;
  /**
   * 条件に合うアイテムを、条件の並び順で返す（limit があれば limit + 1 件まで。次のページがあるかの判定に使う）。
   * 最終着用日の並び替えは、着用履歴を副問い合わせで参照する。
   */
  findByCondition(condition: ItemCondition): Promise<Item[]>;
  /** 登録し、ID を入れたアイテムを返す（トランザクションの中で呼ぶ）。 */
  create(item: Item): Promise<Item>;
  /**
   * 属性・論理削除を、楽観排他ロックで保存する（version を 1 つ上げる）。
   * 無いアイテムは NotFoundError、version の違いは ConflictError。
   */
  update(item: Item, version: number): Promise<void>;
  /** お気に入りだけを保存する（version は確かめも上げもしない）。 */
  updateFavorite(item: Item): Promise<void>;
}
