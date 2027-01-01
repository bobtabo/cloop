/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください
import { sql } from 'drizzle-orm';
import { bigint, index, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

import { jstDatetime } from './types';

/** ユーザー（アカウント）。メールアドレスはプロバイダーごとに user_providers に持つ */
export const users = mysqlTable(
  'users',
  {
    /** ユーザーID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** 利用状態。区分値（active・suspended、値は共通パッケージの区分値の定義で定める）。利用停止の理由・操作した人は user_operations に持つ */
    status: varchar('status', { length: 20 }).notNull().default('active'),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [index('ix_users_status_created').on(t.status, t.createdAt)],
);
