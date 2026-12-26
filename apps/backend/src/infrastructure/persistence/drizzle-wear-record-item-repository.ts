import { eq, sql } from 'drizzle-orm';

import type { WearRecordItemCondition } from '../../domain/wear-record/condition/wear-record-item-condition';
import type { WearRecordItemRepository } from '../../domain/wear-record/repository/wear-record-item-repository';
import { WearStatsVo } from '../../domain/wear-record/valueobject/wear-stats-vo';
import { wearRecordItems, wearRecords } from '../model';
import { conditionWhere, matchesNothing } from '../../support/repositories/condition-where';
import type { DrizzleTransactionRunner } from './drizzle-transaction-runner';

/** 配列の項目は「いずれか」。 */
const whereOf = (condition: WearRecordItemCondition) =>
  conditionWhere(wearRecordItems, condition, { convert: { itemIds: 'itemId', itemImageKeys: 'itemImageKey' } });

/** 着用したアイテム（wear_record_items）の DB のリポジトリ。 */
export class DrizzleWearRecordItemRepository implements WearRecordItemRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findWearStats(condition: WearRecordItemCondition): Promise<WearStatsVo[]> {
    if (matchesNothing(condition)) return [];
    const rows = await this.db
      .select({
        itemId: wearRecordItems.itemId,
        count: sql<number>`COUNT(*)`.mapWith(Number),
        lastWornOn: sql<string | null>`DATE_FORMAT(MAX(${wearRecords.wornOn}), '%Y-%m-%d')`,
      })
      .from(wearRecordItems)
      .innerJoin(wearRecords, eq(wearRecords.id, wearRecordItems.wearRecordId))
      .where(whereOf(condition))
      .groupBy(wearRecordItems.itemId);
    return rows.map((row) => new WearStatsVo(row.itemId, row.lastWornOn, row.count));
  }

  async findReferencedImageKeys(condition: WearRecordItemCondition): Promise<Set<string>> {
    if (matchesNothing(condition)) return new Set();
    const rows = await this.db
      .selectDistinct({ key: wearRecordItems.itemImageKey })
      .from(wearRecordItems)
      .where(whereOf(condition));
    return new Set(rows.flatMap((row) => (row.key ? [row.key] : [])));
  }
}
