/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { sql } from 'drizzle-orm';
import {
  bigint,
  date,
  decimal,
  foreignKey,
  index,
  int,
  mysqlTable,
  text,
  tinyint,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

import { users } from './users';
import { jstDatetime } from './types';

/** 着用履歴。評価は後から登録できるため任意 */
export const wearRecords = mysqlTable(
  'wear_records',
  {
    /** 着用履歴ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** 着用日 */
    wornOn: date('worn_on', { mode: 'string' }).notNull(),
    /** 活動地域（着用時の気象情報に対応する地域）。区分値（値は共通パッケージの区分値の定義で定める） */
    region: varchar('region', { length: 20 }).notNull(),
    /** 着用シーン。区分値（値は共通パッケージの区分値の定義で定める） */
    scene: varchar('scene', { length: 20 }),
    /** 天候（実際の観測。未取得なら NULL）。区分値（値は共通パッケージの区分値の定義で定める） */
    weatherCondition: varchar('weather_condition', { length: 20 }),
    /** 最高気温（℃。観測値） */
    highCelsius: decimal('high_celsius', { precision: 4, scale: 1 }),
    /** 最低気温（℃。観測値） */
    lowCelsius: decimal('low_celsius', { precision: 4, scale: 1 }),
    /** 降水量（mm。観測値） */
    precipitationMm: decimal('precipitation_mm', { precision: 5, scale: 1 }),
    /** 湿度（%。観測値） */
    humidityPercent: tinyint('humidity_percent'),
    /** 風速（m/s。観測値） */
    windSpeedMps: decimal('wind_speed_mps', { precision: 4, scale: 1 }),
    /** 気象情報の取得日時 */
    weatherObservedAt: jstDatetime('weather_observed_at'),
    /** 暑さ／寒さに対する評価（体感評価）。区分値（値は共通パッケージの区分値の定義で定める） */
    feeling: varchar('feeling', { length: 20 }),
    /** 服装に対する満足度（1〜5。星 5 段階） */
    satisfaction: tinyint('satisfaction'),
    /** メモ */
    memo: text('memo'),
    /** 楽観排他ロックのバージョン（更新のたびに 1 増やす） */
    version: int('version').notNull().default(0),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    index('idx_wear_records_user_worn_on').on(t.userId, t.wornOn),
    uniqueIndex('uq_wear_records_id_user').on(t.id, t.userId),
    foreignKey({ name: 'fk_wear_records_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);
