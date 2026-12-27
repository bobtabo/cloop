/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling, Region, Scene, WeatherCondition } from '@cloop/shared';
import { desc } from 'drizzle-orm';

import type { WearRecordCondition } from '../../../domain/wear-record/condition/wear-record-condition';
import { WearRecord } from '../../../domain/wear-record/entity/wear-record';
import type { WearRecordRepository } from '../../../domain/wear-record/repository/wear-record-repository';
import { enumOf, enumOrNull } from '../../../support/enums/enum-guard';
import { wearRecords } from '../../model';
import { conditionWhere } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

type WearRecordRow = typeof wearRecords.$inferSelect;

/**
 * DECIMAL の列の値（文字列）を数値にします。
 *
 * @param value - 列の値
 * @returns 数値。null なら null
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
   * {@inheritDoc WearRecordRepository.findByCondition}
   */
  async findByCondition(condition: WearRecordCondition): Promise<WearRecord[]> {
    const query = this.db
      .select()
      .from(wearRecords)
      .where(conditionWhere(wearRecords, condition))
      .orderBy(desc(wearRecords.wornOn), desc(wearRecords.id));
    const rows = condition.limit === null ? await query : await query.limit(condition.limit);
    return rows.map(toEntity);
  }
}
