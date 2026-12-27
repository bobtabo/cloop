/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { ConflictError } from '../../../../src/errors/conflict-error';
import { NotFoundError } from '../../../../src/errors/not-found-error';
import { WearRecordCondition } from '../../../../src/domain/wear-record/condition/wear-record-condition';
import { WearRecordItemCondition } from '../../../../src/domain/wear-record/condition/wear-record-item-condition';
import { WearRecord } from '../../../../src/domain/wear-record/entity/wear-record';
import { WearRecordItem } from '../../../../src/domain/wear-record/entity/wear-record-item';
import { WearRecordCursor } from '../../../../src/domain/wear-record/valueobject/wear-record-cursor';
import { items, users, wearRecordItems, wearRecords } from '../../../../src/infrastructure/model';
import { DrizzleWearRecordItemRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-wear-record-item-repository';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleWearRecordRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-wear-record-repository';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';

const database = connectTestDatabase();
const { db } = database;
const transactions = new DrizzleTransactionRunner(db);
const repository = new DrizzleWearRecordRepository(transactions);
const itemRepository = new DrizzleWearRecordItemRepository(transactions);
const NOW = new Date('2026-12-27T00:00:00Z');

afterAll(() => database.close());
beforeEach(async () => {
  await truncateAll(database.pool);
  await db.insert(users).values([{ id: 1 }, { id: 2 }]);
});

describe('DrizzleWearRecordRepository', () => {
  it('本人の着用履歴を、着用日の新しい順に上限まで返す（区分値・DECIMAL の列を変換する）', async () => {
    await db.insert(wearRecords).values([
      { userId: 1, wornOn: '2026-12-01', region: 'tokyo' },
      {
        userId: 1,
        wornOn: '2026-12-20',
        region: 'osaka',
        scene: 'work',
        weatherCondition: 'rainy',
        highCelsius: '12.5',
        lowCelsius: '-1.5',
        precipitationMm: '3.0',
        humidityPercent: 70,
        windSpeedMps: '2.4',
        feeling: 'cold',
        satisfaction: 4,
        memo: '朝は寒かった',
      },
      { userId: 1, wornOn: '2026-12-10', region: 'tokyo' },
      { userId: 2, wornOn: '2026-12-25', region: 'tokyo' },
    ]);
    const records = await repository.findByCondition(new WearRecordCondition({ userId: 1, limit: 2 }));
    expect(records.map((record) => record.wornOn)).toEqual(['2026-12-20', '2026-12-10']);
    expect(records[0]).toMatchObject({
      userId: 1,
      region: 'osaka',
      scene: 'work',
      weatherCondition: 'rainy',
      highCelsius: 12.5,
      lowCelsius: -1.5,
      precipitationMm: 3,
      humidityPercent: 70,
      windSpeedMps: 2.4,
      feeling: 'cold',
      satisfaction: 4,
      memo: '朝は寒かった',
    });
    expect(await repository.findByCondition(new WearRecordCondition({ userId: 1, limit: null }))).toHaveLength(3);
  });

  it('登録・楽観排他ロックで更新・物理削除する（DECIMAL・日時の列を保存する）', async () => {
    const record = WearRecord.create(
      1,
      { wornOn: '2026-12-26', region: 'tokyo', scene: 'work' },
      { feeling: 'cold', satisfaction: 3, memo: 'メモ' },
      NOW,
    );
    record.observe({
      weatherCondition: 'rainy',
      highCelsius: 12.5,
      lowCelsius: -1.5,
      precipitationMm: 3,
      humidityPercent: 70,
      windSpeedMps: 2.4,
      observedAt: NOW,
    });
    const created = await repository.create(record);
    const found = await repository.findById(new WearRecordCondition({ userId: 1, id: created.requiredId }));
    expect(found).toMatchObject({
      wornOn: '2026-12-26',
      scene: 'work',
      highCelsius: 12.5,
      lowCelsius: -1.5,
      windSpeedMps: 2.4,
      weatherObservedAt: NOW,
      version: 0,
    });
    expect(await repository.findById(new WearRecordCondition({ userId: 2, id: created.requiredId }))).toBeNull();

    found!.changeRecord({ wornOn: '2026-12-25', region: 'osaka', scene: null }, NOW);
    found!.observe(null);
    await repository.update(found!, 0);
    await expect(repository.update(found!, 0)).rejects.toThrow(ConflictError);
    await expect(repository.update(new WearRecord({ ...found!, userId: 2 }), 1)).rejects.toThrow(NotFoundError);
    expect(await repository.findById(new WearRecordCondition({ userId: 1, id: created.requiredId }))).toMatchObject({
      wornOn: '2026-12-25',
      region: 'osaka',
      scene: null,
      highCelsius: null,
      weatherObservedAt: null,
      version: 1,
    });

    await db.insert(items).values({ id: 1, userId: 1, name: 'a', category: 'tops' });
    await itemRepository.create([
      new WearRecordItem({
        wearRecordId: created.requiredId,
        itemId: 1,
        userId: 1,
        itemName: 'a',
        itemCategory: 'tops',
        itemImageKey: null,
      }),
    ]);
    await expect(repository.delete(found!, 0)).rejects.toThrow(ConflictError);
    await repository.delete(found!, 1);
    await expect(repository.delete(found!, 1)).rejects.toThrow(NotFoundError);
    expect(await db.select().from(wearRecordItems)).toEqual([]);
  });

  it('着用日の範囲・着用シーン・着用したアイテムで絞り込み、カーソルの続きを読む', async () => {
    await db.insert(items).values([
      { id: 1, userId: 1, name: 'a', category: 'tops' },
      { id: 2, userId: 1, name: 'b', category: 'bottoms' },
    ]);
    await db.insert(wearRecords).values([
      { id: 1, userId: 1, wornOn: '2026-12-01', region: 'tokyo', scene: 'work' },
      { id: 2, userId: 1, wornOn: '2026-12-05', region: 'tokyo', scene: 'holiday' },
      { id: 3, userId: 1, wornOn: '2026-12-05', region: 'tokyo', scene: 'outing' },
      { id: 4, userId: 1, wornOn: '2026-12-09', region: 'tokyo' },
    ]);
    await itemRepository.create(
      [
        [1, 1],
        [2, 2],
        [3, 1],
        [3, 2],
      ].map(
        ([wearRecordId, itemId]) =>
          new WearRecordItem({
            wearRecordId: wearRecordId!,
            itemId: itemId!,
            userId: 1,
            itemName: 'n',
            itemCategory: 'tops',
            itemImageKey: null,
          }),
      ),
    );
    const ids = async (fields: ConstructorParameters<typeof WearRecordCondition>[0]) =>
      (await repository.findByCondition(new WearRecordCondition({ userId: 1, ...fields }))).map((r) => r.requiredId);
    expect(await ids({})).toEqual([4, 3, 2, 1]);
    expect(await ids({ sortType: 'asc' })).toEqual([1, 2, 3, 4]);
    expect(await ids({ wornOnFrom: '2026-12-02', wornOnTo: '2026-12-05' })).toEqual([3, 2]);
    expect(await ids({ scenes: ['work', 'outing'] })).toEqual([3, 1]);
    expect(await ids({ itemIds: [1] })).toEqual([3, 1]);
    expect(await ids({ itemIds: [] })).toEqual([]);
    expect(await ids({ after: new WearRecordCursor('desc', '2026-12-05', 3), limit: 2 })).toEqual([2, 1]);
    expect(await ids({ sortType: 'asc', after: new WearRecordCursor('asc', '2026-12-05', 2) })).toEqual([3, 4]);

    await itemRepository.deleteByCondition(new WearRecordItemCondition({ userId: 1, wearRecordId: 3 }));
    expect(await ids({ itemIds: [2] })).toEqual([2]);
  });
});
