import type { ItemImageCondition } from '../condition/item-image-condition';
import type { ItemImage } from '../entity/item-image';

/** アイテムの画像（item_images）のリポジトリ。アイテムの持ち主の確認は、呼ぶ側がアイテムで行う。 */
export interface ItemImageRepository {
  /** 条件に合う画像（アイテムごとの表示順）。 */
  findByCondition(condition: ItemImageCondition): Promise<ItemImage[]>;
  /** 条件に合うアイテムごとの代表画像（表示順が最初の画像。画像の無いアイテムは含めない）。 */
  findRepresentatives(condition: ItemImageCondition): Promise<ItemImage[]>;
  /** 登録する（トランザクションの中で呼ぶ）。 */
  create(images: readonly ItemImage[]): Promise<void>;
  /** 条件に合う画像を消す。 */
  deleteByCondition(condition: ItemImageCondition): Promise<void>;
  /** 同じアイテムの画像の表示順を付け直す（表示順の一意の制約に当たらないように並べ替える）。 */
  updateSortOrders(images: readonly ItemImage[]): Promise<void>;
}
