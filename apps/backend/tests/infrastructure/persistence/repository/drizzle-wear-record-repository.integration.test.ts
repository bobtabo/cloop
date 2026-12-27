/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { WearRecordCondition } from '../../../../src/domain/wear-record/condition/wear-record-condition';
import { users, wearRecords } from '../../../../src/infrastructure/model';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleWearRecordRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-wear-record-repository';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';

const database = connectTestDatabase();
const { db } = database;
const repository = new DrizzleWearRecordRepository(new DrizzleTransactionRunner(db));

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
});
