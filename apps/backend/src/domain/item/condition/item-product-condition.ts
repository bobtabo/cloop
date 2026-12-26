import type { ExternalService } from '@cloop/shared';

import type { ItemProductFields } from '../entity/item-product';
import { assign } from '../../../support/mappers/assign';

/** アイテムに紐付けた商品情報（item_products）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class ItemProductCondition {
  readonly itemId: number | null = null;
  readonly service: ExternalService | null = null;
  readonly externalId: string | null = null;
  readonly productName: string | null = null;
  readonly price: number | null = null;
  readonly shopName: string | null = null;
  readonly url: string | null = null;
  readonly fetchedAt: Date | null = null;

  constructor(fields: Partial<ItemProductFields> = {}) {
    assign(this, fields);
  }
}
