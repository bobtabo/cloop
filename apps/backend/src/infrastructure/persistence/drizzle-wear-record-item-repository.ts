import { and, eq, inArray, sql } from 'drizzle-orm';

import type { WearRecordItemRepository } from '../../domain/wear-record/repository/wear-record-item-repository';
import { WearStatsVo } from '../../domain/wear-record/valueobject/wear-stats-vo';
import { wearRecordItems, wearRecords } from '../model';
import type { DrizzleTransactionRunner } from './database';

/** 着用履歴のアイテム（wear_record_items）の DB のリポジトリ。 */
export class DrizzleWearRecordItemRepository implements WearRecordItemRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findWearStats(userId: number, itemIds: readonly number[]): Promise<WearStatsVo[]> {
    if (itemIds.length === 0) return [];
    const rows = await this.db
      .select({
        itemId: wearRecordItems.itemId,
        count: sql<number>`COUNT(*)`.mapWith(Number),
        lastWornOn: sql<string | null>`DATE_FORMAT(MAX(${wearRecords.wornOn}), '%Y-%m-%d')`,
      })
      .from(wearRecordItems)
      .innerJoin(wearRecords, eq(wearRecords.id, wearRecordItems.wearRecordId))
      .where(and(eq(wearRecordItems.userId, userId), inArray(wearRecordItems.itemId, [...itemIds])))
      .groupBy(wearRecordItems.itemId);
    return rows.map((row) => new WearStatsVo(row.itemId, row.lastWornOn, row.count));
  }

  async findReferencedImageKeys(userId: number, keys: readonly string[]): Promise<Set<string>> {
    if (keys.length === 0) return new Set();
    const rows = await this.db
      .selectDistinct({ key: wearRecordItems.itemImageKey })
      .from(wearRecordItems)
      .where(and(eq(wearRecordItems.userId, userId), inArray(wearRecordItems.itemImageKey, [...keys])));
    return new Set(rows.flatMap((row) => (row.key ? [row.key] : [])));
  }
}
