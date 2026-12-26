import type { ExternalService } from '@cloop/shared';

import type { ItemProductFields } from '../entity/item-product';

/** アイテムに紐付けた商品情報（item_products）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class ItemProductCondition {
  readonly itemId: number | null;
  readonly service: ExternalService | null;
  readonly externalId: string | null;
  readonly productName: string | null;
  readonly price: number | null;
  readonly shopName: string | null;
  readonly url: string | null;
  readonly fetchedAt: Date | null;

  constructor(fields: Partial<ItemProductFields> = {}) {
    this.itemId = fields.itemId ?? null;
    this.service = fields.service ?? null;
    this.externalId = fields.externalId ?? null;
    this.productName = fields.productName ?? null;
    this.price = fields.price ?? null;
    this.shopName = fields.shopName ?? null;
    this.url = fields.url ?? null;
    this.fetchedAt = fields.fetchedAt ?? null;
  }
}
