/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { eq, sql } from 'drizzle-orm';

import type { WearRecordItemCondition } from '../../../domain/wear-record/condition/wear-record-item-condition';
import { WearRecordItem } from '../../../domain/wear-record/entity/wear-record-item';
import type { WearRecordItemRepository } from '../../../domain/wear-record/repository/wear-record-item-repository';
import { WearStatsVo } from '../../../domain/wear-record/valueobject/wear-stats-vo';
import { wearRecordItems, wearRecords } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, matchesNothing } from '../condition-where';
import { enumOf } from '../../../support/enums/enum-guard';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

/**
 * Condition の項目で絞る条件を作ります（配列の項目は「いずれか」）。
 *
 * @param condition - 検索条件
 * @returns WHERE の条件
 */
const whereOf = (condition: WearRecordItemCondition) =>
  conditionWhere(wearRecordItems, condition, {
    convert: { wearRecordIds: 'wearRecordId', itemIds: 'itemId', itemImageKeys: 'itemImageKey' },
  });

/**
 * 着用したアイテム（wear_record_items）の DB の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleWearRecordItemRepository implements WearRecordItemRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクションの実行
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまのクエリの投げ先を返します（トランザクションの中なら同じトランザクション）。
   *
   * @returns クエリの投げ先
   */
  private get db() {
    return this.transactions.executor();
  }

  /**
   * {@inheritDoc WearRecordItemRepository.findByCondition}
   */
  async findByCondition(condition: WearRecordItemCondition): Promise<WearRecordItem[]> {
    if (matchesNothing(condition)) return [];
    const rows = await this.db.select().from(wearRecordItems).where(whereOf(condition));
    return rows.map(
      (row) =>
        new WearRecordItem({
          ...row,
          itemCategory: enumOf(Category, row.itemCategory, 'wear_record_items.item_category'),
        }),
    );
  }

  /**
   * {@inheritDoc WearRecordItemRepository.findWearStats}
   */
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

  /**
   * {@inheritDoc WearRecordItemRepository.findReferencedImageKeys}
   */
  async findReferencedImageKeys(condition: WearRecordItemCondition): Promise<Set<string>> {
    if (matchesNothing(condition)) return new Set();
    const rows = await this.db
      .selectDistinct({ key: wearRecordItems.itemImageKey })
      .from(wearRecordItems)
      .where(whereOf(condition));
    return new Set(rows.flatMap((row) => (row.key ? [row.key] : [])));
  }

  /**
   * {@inheritDoc WearRecordItemRepository.create}
   */
  async create(items: readonly WearRecordItem[]): Promise<void> {
    if (items.length === 0) return;
    await this.db.insert(wearRecordItems).values(items.map((item) => columnValues(wearRecordItems, item, [])));
  }

  /**
   * {@inheritDoc WearRecordItemRepository.deleteByCondition}
   */
  async deleteByCondition(condition: WearRecordItemCondition): Promise<void> {
    if (matchesNothing(condition)) return;
    await this.db.delete(wearRecordItems).where(whereOf(condition));
  }
}
