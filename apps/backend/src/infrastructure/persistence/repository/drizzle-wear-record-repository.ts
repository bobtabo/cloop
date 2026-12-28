/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling, Region, Scene, WeatherCondition } from '@cloop/shared';
import { and, asc, desc, eq, gt, gte, inArray, lt, lte, or, type SQL } from 'drizzle-orm';

import type { WearRecordCondition } from '../../../domain/wear-record/condition/wear-record-condition';
import { WearRecord } from '../../../domain/wear-record/entity/wear-record';
import type { WearRecordRepository } from '../../../domain/wear-record/repository/wear-record-repository';
import { enumOf, enumOrNull } from '../../../support/enums/enum-guard';
import { wearRecordItems, wearRecords } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, matchesNothing } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';
import { deleteWithVersion, updateWithVersion } from '../optimistic-lock';

type WearRecordRow = typeof wearRecords.$inferSelect;

/**
 * DECIMAL の列の値（文字列）を数値にします。
 *
 * @param value - 列の値
 * @returns 数値。
 * null なら null
 */
const decimalOrNull = (value: string | null): number | null => (value === null ? null : Number(value));

/**
 * 行をエンティティにします（区分値・DECIMAL の列を変換します）。
 *
 * @param row - 行
 * @returns 着用履歴
 */
const toEntity = (row: WearRecordRow): WearRecord =>
  new WearRecord({
    ...row,
    region: enumOf(Region, row.region, 'wear_records.region'),
    scene: enumOrNull(Scene, row.scene, 'wear_records.scene'),
    weatherCondition: enumOrNull(WeatherCondition, row.weatherCondition, 'wear_records.weather_condition'),
    highCelsius: decimalOrNull(row.highCelsius),
    lowCelsius: decimalOrNull(row.lowCelsius),
    precipitationMm: decimalOrNull(row.precipitationMm),
    windSpeedMps: decimalOrNull(row.windSpeedMps),
    feeling: enumOrNull(Feeling, row.feeling, 'wear_records.feeling'),
  });

/**
 * 数値を DECIMAL の列の値（文字列）にします。
 *
 * @param value - 数値
 * @returns 列の値。
 * null なら null
 */
const decimalValue = (value: number | null): string | null => (value === null ? null : String(value));

/**
 * エンティティを列の値にします（DECIMAL の列は文字列にします）。
 *
 * @param record - 着用履歴
 * @param excludes - 含めない項目
 * @returns 列の値
 */
const toColumns = (record: WearRecord, excludes: readonly string[]) => ({
  ...columnValues(wearRecords, record, excludes),
  highCelsius: decimalValue(record.highCelsius),
  lowCelsius: decimalValue(record.lowCelsius),
  precipitationMm: decimalValue(record.precipitationMm),
  windSpeedMps: decimalValue(record.windSpeedMps),
});

/**
 * 本人の着用履歴の行の条件を作ります（ほかのユーザーの行は「無い」と同じ扱いにします）。
 *
 * @param record - 着用履歴
 * @returns 行の条件
 */
const owned = (record: WearRecord) =>
  and(eq(wearRecords.id, record.requiredId), eq(wearRecords.userId, record.userId))!;

/**
 * 着用履歴の Repository を Drizzle ORM で実装するクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleWearRecordRepository implements WearRecordRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクションの実行（トランザクションの中なら、その接続を使います）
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
   * 検索条件を WHERE 句にします（着用日の範囲・着用したアイテム・前のページの続き）。
   *
   * @param condition - 検索条件
   * @returns WHERE 句
   */
  private whereOf(condition: WearRecordCondition): SQL {
    const extra: SQL[] = [];
    if (condition.wornOnFrom !== null) extra.push(gte(wearRecords.wornOn, condition.wornOnFrom));
    if (condition.wornOnTo !== null) extra.push(lte(wearRecords.wornOn, condition.wornOnTo));
    if (condition.itemIds !== null) {
      extra.push(
        inArray(
          wearRecords.id,
          this.db
            .select({ id: wearRecordItems.wearRecordId })
            .from(wearRecordItems)
            .where(inArray(wearRecordItems.itemId, [...condition.itemIds])),
        ),
      );
    }
    if (condition.after) {
      // キーセット方式：前のページの最後の行（着用日・ID）より後ろだけを読む
      const { wornOn, id } = condition.after;
      const beyond = condition.sortType === 'desc' ? lt : gt;
      extra.push(
        or(beyond(wearRecords.wornOn, wornOn), and(eq(wearRecords.wornOn, wornOn), beyond(wearRecords.id, id)))!,
      );
    }
    return conditionWhere(wearRecords, condition, { convert: { scenes: 'scene' }, extra });
  }

  /**
   * {@inheritDoc WearRecordRepository.findById}
   */
  async findById(condition: WearRecordCondition): Promise<WearRecord | null> {
    const [row] = await this.db.select().from(wearRecords).where(this.whereOf(condition)).limit(1);
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc WearRecordRepository.findByCondition}
   */
  async findByCondition(condition: WearRecordCondition): Promise<WearRecord[]> {
    if (matchesNothing(condition)) return [];
    const order = condition.sortType === 'desc' ? desc : asc;
    const query = this.db
      .select()
      .from(wearRecords)
      .where(this.whereOf(condition))
      .orderBy(order(wearRecords.wornOn), order(wearRecords.id));
    const rows = condition.limit === null ? await query : await query.limit(condition.limit);
    return rows.map(toEntity);
  }

  /**
   * {@inheritDoc WearRecordRepository.create}
   */
  async create(record: WearRecord): Promise<WearRecord> {
    const [result] = await this.db.insert(wearRecords).values(toColumns(record, ['id']));
    return new WearRecord({ ...record, id: result.insertId });
  }

  /**
   * {@inheritDoc WearRecordRepository.update}
   */
  async update(record: WearRecord, version: number): Promise<void> {
    await updateWithVersion(this.db, wearRecords, {
      where: owned(record),
      version,
      set: toColumns(record, ['id', 'userId', 'version', 'createdAt', 'updatedAt']),
    });
  }

  /**
   * {@inheritDoc WearRecordRepository.delete}
   */
  async delete(record: WearRecord, version: number): Promise<void> {
    await deleteWithVersion(this.db, wearRecords, { where: owned(record), version });
  }
}
