import type { ItemProduct } from '../entity/item-product';

/** アイテムに紐付けた商品情報（item_products）のリポジトリ。 */
export interface ItemProductRepository {
  findByItemId(itemId: number): Promise<ItemProduct | null>;
}
