import type { ItemImage } from '../entity/item-image';

/** アイテムの画像（item_images）のリポジトリ。アイテムの持ち主の確認は、呼ぶ側がアイテムで行う。 */
export interface ItemImageRepository {
  /** アイテムの画像（表示順）。 */
  findByItemId(itemId: number): Promise<ItemImage[]>;
  /** 各アイテムの代表画像（表示順が最初の画像。画像の無いアイテムは含めない）。 */
  findRepresentativesByItemIds(itemIds: readonly number[]): Promise<ItemImage[]>;
  /** 登録する（トランザクションの中で呼ぶ）。 */
  create(images: readonly ItemImage[]): Promise<void>;
  /** 指定の画像を消す。 */
  deleteByIds(itemId: number, ids: readonly number[]): Promise<void>;
  /** 表示順を付け直す（表示順の一意の制約に当たらないように並べ替える）。 */
  updateSortOrders(itemId: number, images: readonly ItemImage[]): Promise<void>;
}
