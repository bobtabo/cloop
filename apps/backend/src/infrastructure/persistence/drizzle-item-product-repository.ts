import { ExternalService } from '@cloop/shared';

import type { ItemProductCondition } from '../../domain/item/condition/item-product-condition';
import { ItemProduct } from '../../domain/item/entity/item-product';
import type { ItemProductRepository } from '../../domain/item/repository/item-product-repository';
import { itemProducts } from '../model';
import { conditionWhere } from './condition-where';
import type { DrizzleTransactionRunner } from './database';
import { enumOrNull } from './enum';

/** アイテムに紐付けた商品情報（item_products）の DB のリポジトリ。 */
export class DrizzleItemProductRepository implements ItemProductRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findById(condition: ItemProductCondition): Promise<ItemProduct | null> {
    const [row] = await this.db
      .select()
      .from(itemProducts)
      .where(
        conditionWhere([
          [itemProducts.itemId, condition.itemId],
          [itemProducts.service, condition.service],
          [itemProducts.externalId, condition.externalId],
          [itemProducts.productName, condition.productName],
          [itemProducts.price, condition.price],
          [itemProducts.shopName, condition.shopName],
          [itemProducts.url, condition.url],
          [itemProducts.fetchedAt, condition.fetchedAt],
        ]),
      )
      .limit(1);
    if (!row) return null;
    const service = enumOrNull(ExternalService, row.service, 'item_products.service');
    if (service === null) throw new Error('item_products.service がありません');
    return new ItemProduct({
      itemId: row.itemId,
      service,
      externalId: row.externalId,
      productName: row.productName,
      price: row.price,
      shopName: row.shopName,
      url: row.url,
      fetchedAt: row.fetchedAt,
    });
  }
}
