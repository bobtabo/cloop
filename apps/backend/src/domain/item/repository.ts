import type { ItemAttributes, ItemDetail, ItemQuery, ItemSummaryRecord } from './index';

/** 編集後の画像（並び順のとおり。既存の画像は ID、新しい画像は保存領域のキー）。 */
export type ItemImagePlan = ({ kind: 'existing'; id: number } | { kind: 'new'; storageKey: string })[];

/**
 * アイテム（items・item_images・item_products と着用の集計。#20）。
 * すべてユーザー ID で絞る（ほかのユーザーの・論理削除済みのアイテムは「無い」と同じ扱い。#29）。
 */
export interface ItemRepository {
  /** 登録する（トランザクションの中で呼ぶ）。登録したアイテムの ID を、渡した順に返す。 */
  create(
    userId: number,
    items: readonly (ItemAttributes & { imageKeys: readonly string[] })[],
    now: Date,
  ): Promise<number[]>;
  findById(userId: number, itemId: number): Promise<ItemDetail | null>;
  /** limit + 1 件まで返す（次のページがあるかの判定に使う）。sortValue はカーソルに入れる並び替えの値。 */
  list(userId: number, query: ItemQuery): Promise<(ItemSummaryRecord & { sortValue: string | null })[]>;
  /**
   * 属性と画像を更新する（トランザクションの中で呼ぶ。楽観排他ロック）。
   * 既存の画像の ID がそのアイテムのものでなければ BusinessRuleError（image_not_found）。消した画像のキーを返す。
   */
  update(
    userId: number,
    itemId: number,
    input: { attributes: ItemAttributes; images: ItemImagePlan; version: number },
    now: Date,
  ): Promise<{ removedKeys: string[] }>;
  /** お気に入りを設定する（version は確かめも上げもしない）。アイテムが無ければ false。 */
  setFavorite(userId: number, itemId: number, isFavorite: boolean): Promise<boolean>;
  /** 論理削除する（楽観排他ロック）。 */
  softDelete(userId: number, itemId: number, version: number, now: Date): Promise<void>;
  /** 着用履歴から参照されている画像のキー（消さずに残す。#24）。 */
  findKeysReferencedByWearRecords(userId: number, keys: readonly string[]): Promise<Set<string>>;
}
