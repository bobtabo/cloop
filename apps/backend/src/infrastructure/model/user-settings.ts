/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { sql } from 'drizzle-orm';
import { bigint, foreignKey, int, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

import { users } from './users';
import { jstDatetime } from './types';

/** 利用設定（コーディネート提案に使う）。ユーザーと 1 対 1 */
export const userSettings = mysqlTable(
  'user_settings',
  {
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull().primaryKey(),
    /** 活動地域。未設定を許容する（初回登録直後）。区分値（値は共通パッケージの区分値の定義で定める） */
    region: varchar('region', { length: 20 }),
    /** 体感の傾向。区分値（値は共通パッケージの区分値の定義で定める） */
    temperatureTendency: varchar('temperature_tendency', { length: 20 }).notNull(),
    /** ライフスタイル。区分値（値は共通パッケージの区分値の定義で定める） */
    lifestyle: varchar('lifestyle', { length: 20 }),
    /** 楽観排他ロックのバージョン（更新のたびに 1 増やす） */
    version: int('version').notNull().default(0),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    foreignKey({ name: 'fk_user_settings_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);
