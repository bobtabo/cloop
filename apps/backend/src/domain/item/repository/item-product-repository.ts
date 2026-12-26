import type { ItemProductCondition } from '../condition/item-product-condition';
import type { ItemProduct } from '../entity/item-product';

/** アイテムに紐付けた商品情報（item_products）のリポジトリ。 */
export interface ItemProductRepository {
  /** 1 件を特定して取る。 */
  findById(condition: ItemProductCondition): Promise<ItemProduct | null>;
}
