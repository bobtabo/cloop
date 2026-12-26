import { eq, sql } from 'drizzle-orm';

import type { WearRecordItemCondition } from '../../domain/wear-record/condition/wear-record-item-condition';
import type { WearRecordItemRepository } from '../../domain/wear-record/repository/wear-record-item-repository';
import { WearStatsVo } from '../../domain/wear-record/valueobject/wear-stats-vo';
import { wearRecordItems, wearRecords } from '../model';
import { type ConditionEntry, conditionWhere, matchesNothing } from './condition-where';
import type { DrizzleTransactionRunner } from './database';

const entriesOf = (condition: WearRecordItemCondition): ConditionEntry[] => [
  [wearRecordItems.wearRecordId, condition.wearRecordId],
  [wearRecordItems.itemId, condition.itemId],
  [wearRecordItems.userId, condition.userId],
  [wearRecordItems.itemName, condition.itemName],
  [wearRecordItems.itemCategory, condition.itemCategory],
  [wearRecordItems.itemImageKey, condition.itemImageKey],
  [wearRecordItems.itemId, condition.itemIds],
  [wearRecordItems.itemImageKey, condition.itemImageKeys],
];

/** 着用したアイテム（wear_record_items）の DB のリポジトリ。 */
export class DrizzleWearRecordItemRepository implements WearRecordItemRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findWearStats(condition: WearRecordItemCondition): Promise<WearStatsVo[]> {
    const entries = entriesOf(condition);
    if (matchesNothing(entries)) return [];
    const rows = await this.db
      .select({
        itemId: wearRecordItems.itemId,
        count: sql<number>`COUNT(*)`.mapWith(Number),
        lastWornOn: sql<string | null>`DATE_FORMAT(MAX(${wearRecords.wornOn}), '%Y-%m-%d')`,
      })
      .from(wearRecordItems)
      .innerJoin(wearRecords, eq(wearRecords.id, wearRecordItems.wearRecordId))
      .where(conditionWhere(entries))
      .groupBy(wearRecordItems.itemId);
    return rows.map((row) => new WearStatsVo(row.itemId, row.lastWornOn, row.count));
  }

  async findReferencedImageKeys(condition: WearRecordItemCondition): Promise<Set<string>> {
    const entries = entriesOf(condition);
    if (matchesNothing(entries)) return new Set();
    const rows = await this.db
      .selectDistinct({ key: wearRecordItems.itemImageKey })
      .from(wearRecordItems)
      .where(conditionWhere(entries));
    return new Set(rows.flatMap((row) => (row.key ? [row.key] : [])));
  }
}
