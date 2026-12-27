/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { ItemImageCondition } from '../../../../src/domain/item/condition/item-image-condition';
import { ItemProductCondition } from '../../../../src/domain/item/condition/item-product-condition';
import { Item } from '../../../../src/domain/item/entity/item';
import { ItemImage } from '../../../../src/domain/item/entity/item-image';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';
import { itemImages, itemProducts, users } from '../../../../src/infrastructure/model';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleItemImageRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-item-image-repository';
import { DrizzleItemProductRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-item-product-repository';
import { DrizzleItemRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-item-repository';

const database = connectTestDatabase();
const { db } = database;
const transactions = new DrizzleTransactionRunner(db);
const items = new DrizzleItemRepository(transactions);
const images = new DrizzleItemImageRepository(transactions);
const products = new DrizzleItemProductRepository(transactions);

afterAll(() => database.close());
beforeEach(async () => {
  await truncateAll(database.pool);
  await db.insert(users).values({ id: 1 });
});

const now = new Date('2026-12-26T10:00:00+09:00');
const key = (n: number) => `items/1/00000000-0000-4000-8000-${String(n).padStart(12, '0')}.jpg`;

async function createItem(imageCount: number): Promise<number> {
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
  const id = item.requiredId;
  await images.create(Array.from({ length: imageCount }, (_, i) => ItemImage.create(id, key(id * 10 + i), i, now)));
  return id;
}

describe('DrizzleItemImageRepository', () => {
  it('保存先のキーのいずれかで探す', async () => {
    const a = await createItem(2);
    const b = await createItem(1);
    const found = await images.findByCondition(
      new ItemImageCondition({ storageKeys: [key(a * 10 + 1), key(b * 10), key(999)] }),
    );
    expect(found.map((image) => image.storageKey)).toEqual([key(a * 10 + 1), key(b * 10)]);
    expect(await images.findByCondition(new ItemImageCondition({ storageKeys: [] }))).toEqual([]);
  });

  it('表示順で読み、アイテムごとの代表画像を返す（画像の無いアイテムは含めない）', async () => {
    const a = await createItem(3);
    const b = await createItem(1);
    const c = await createItem(0);
    expect(
      (await images.findByCondition(new ItemImageCondition({ itemId: a }))).map((image) => [
        image.storageKey,
        image.sortOrder,
      ]),
    ).toEqual([
      [key(10), 0],
      [key(11), 1],
      [key(12), 2],
    ]);
    const representatives = await images.findRepresentatives(new ItemImageCondition({ itemIds: [a, b, c] }));
    expect(representatives.map((image) => [image.itemId, image.storageKey]).sort()).toEqual([
      [a, key(10)],
      [b, key(20)],
    ]);
  });

  it('画像を消し、表示順の一意の制約に当たらずに並べ替える', async () => {
    const id = await createItem(3);
    const [i1, i2, i3] = await images.findByCondition(new ItemImageCondition({ itemId: id }));
    await images.deleteByCondition(new ItemImageCondition({ itemId: id, ids: [i2!.requiredId] }));
    i3!.sortOrder = 0;
    i1!.sortOrder = 2;
    await images.updateSortOrders([i3!, i1!]);
    await images.create([ItemImage.create(id, key(99), 1, now)]);
    expect(
      (await images.findByCondition(new ItemImageCondition({ itemId: id }))).map((image) => image.storageKey),
    ).toEqual([key(12), key(99), key(10)]);
    const orders = await db.select({ order: itemImages.sortOrder }).from(itemImages).where(eq(itemImages.itemId, id));
    expect(orders.map((row) => row.order).sort()).toEqual([0, 1, 2]);
  });
});

describe('DrizzleItemProductRepository', () => {
  it('紐付けた商品情報を読む（無ければ null）', async () => {
    const id = await createItem(0);
    expect(await products.findById(new ItemProductCondition({ itemId: id }))).toBeNull();
    await db.insert(itemProducts).values({
      itemId: id,
      service: 'rakuten',
      externalId: 'shop:1',
      productName: '商品',
      url: 'https://item.example.test/1',
      fetchedAt: now,
    });
    expect(await products.findById(new ItemProductCondition({ itemId: id }))).toMatchObject({
      service: 'rakuten',
      externalId: 'shop:1',
      productName: '商品',
      price: null,
      fetchedAt: now,
    });
  });
});
