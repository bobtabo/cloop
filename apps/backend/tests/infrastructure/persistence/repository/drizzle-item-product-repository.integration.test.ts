/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { ItemProductCondition } from '../../../../src/domain/item/condition/item-product-condition';
import { Item } from '../../../../src/domain/item/entity/item';
import { ItemProduct } from '../../../../src/domain/item/entity/item-product';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';
import { users } from '../../../../src/infrastructure/model';
import { DrizzleItemProductRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-item-product-repository';
import { DrizzleItemRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-item-repository';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';

const database = connectTestDatabase();
const { db } = database;
const transactions = new DrizzleTransactionRunner(db);
const items = new DrizzleItemRepository(transactions);
const products = new DrizzleItemProductRepository(transactions);
const now = new Date('2026-12-26T10:00:00+09:00');

afterAll(() => database.close());
beforeEach(async () => {
  await truncateAll(database.pool);
  await db.insert(users).values([{ id: 1 }]);
});

const product = (overrides: Partial<ItemProduct> = {}) =>
  new ItemProduct({
    itemId: 1,
    service: 'rakuten',
    externalId: 'shop:1',
    productName: 'ウールニット',
    price: 5980,
    shopName: 'ショップ A',
    url: 'https://item.rakuten.co.jp/shop/1/',
    fetchedAt: now,
    ...overrides,
  });

describe('DrizzleItemProductRepository', () => {
  it('登録し、取得し直したら上書きし、条件で消す', async () => {
    const item = await items.create(
      Item.create(
        1,
        {
          name: 'ニット',
          category: 'tops',
          color: null,
          pattern: null,
          material: null,
          thickness: null,
          size: null,
          brand: null,
          purchasePrice: null,
          purchaseDate: null,
          purchaseShop: null,
          memo: null,
        },
        now,
      ),
    );
    const condition = new ItemProductCondition({ itemId: item.requiredId });
    await products.save(product({ itemId: item.requiredId }));
    expect(await products.findById(condition)).toEqual(product({ itemId: item.requiredId }));

    const later = new Date('2026-12-27T09:00:00+09:00');
    const replaced = product({
      itemId: item.requiredId,
      service: 'yahoo',
      externalId: 'store_2',
      price: null,
      shopName: null,
      url: 'https://store.shopping.yahoo.co.jp/s/2.html',
      fetchedAt: later,
    });
    await products.save(replaced);
    expect(await products.findById(condition)).toEqual(replaced);

    await products.deleteByCondition(condition);
    expect(await products.findById(condition)).toBeNull();
  });
});
