/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { WearRecordItemCondition } from '../../../../src/domain/wear-record/condition/wear-record-item-condition';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';
import { items, users, wearRecordItems, wearRecords } from '../../../../src/infrastructure/model';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleWearRecordItemRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-wear-record-item-repository';

const database = connectTestDatabase();
const { db } = database;
const repository = new DrizzleWearRecordItemRepository(new DrizzleTransactionRunner(db));

afterAll(() => database.close());
beforeEach(async () => {
  await truncateAll(database.pool);
  await db.insert(users).values([{ id: 1 }, { id: 2 }]);
  await db.insert(items).values([
    { id: 1, userId: 1, name: 'a', category: 'tops' },
    { id: 2, userId: 1, name: 'b', category: 'tops' },
    { id: 3, userId: 1, name: 'c', category: 'tops' },
  ]);
});

async function wear(itemId: number, wornOn: string, imageKey: string | null = null) {
  const [record] = await db.insert(wearRecords).values({ userId: 1, wornOn, region: 'tokyo' });
  await db.insert(wearRecordItems).values({
    wearRecordId: record.insertId,
    itemId,
    userId: 1,
    itemName: 'n',
    itemCategory: 'tops',
    itemImageKey: imageKey,
  });
}

describe('DrizzleWearRecordItemRepository', () => {
  it('アイテムごとの最終着用日・回数を返す（未着用は含めない・ほかのユーザーには返さない）', async () => {
    await wear(1, '2026-12-10');
    await wear(1, '2026-12-20');
    await wear(2, '2026-12-05');
    const stats = await repository.findWearStats(new WearRecordItemCondition({ userId: 1, itemIds: [1, 2, 3] }));
    expect(stats.map((s) => [s.itemId, s.lastWornOn, s.wearCount]).sort()).toEqual([
      [1, '2026-12-20', 2],
      [2, '2026-12-05', 1],
    ]);
    expect(await repository.findWearStats(new WearRecordItemCondition({ userId: 2, itemIds: [1, 2] }))).toEqual([]);
  });

  it('着用履歴から参照されている画像のキーを返す', async () => {
    await wear(1, '2026-12-01', 'items/1/a.jpg');
    expect([
      ...(await repository.findReferencedImageKeys(
        new WearRecordItemCondition({ userId: 1, itemImageKeys: ['items/1/a.jpg', 'items/1/b.jpg'] }),
      )),
    ]).toEqual(['items/1/a.jpg']);
    expect(
      (
        await repository.findReferencedImageKeys(
          new WearRecordItemCondition({ userId: 2, itemImageKeys: ['items/1/a.jpg'] }),
        )
      ).size,
    ).toBe(0);
  });

  it('着用履歴 ID で、着用したアイテムを返す', async () => {
    await wear(1, '2026-12-10', 'items/1/a.jpg');
    await wear(2, '2026-12-11');
    const [first] = await db.select().from(wearRecords).orderBy(wearRecords.id).limit(1);
    const found = await repository.findByCondition(new WearRecordItemCondition({ wearRecordIds: [first!.id] }));
    expect(found).toEqual([
      expect.objectContaining({
        wearRecordId: first!.id,
        itemId: 1,
        itemName: 'n',
        itemCategory: 'tops',
        itemImageKey: 'items/1/a.jpg',
      }),
    ]);
    expect(await repository.findByCondition(new WearRecordItemCondition({ wearRecordIds: [] }))).toEqual([]);
  });
});
