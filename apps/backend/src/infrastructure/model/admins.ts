/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください
import { sql } from 'drizzle-orm';
import { bigint, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';

import { jstDatetime } from './types';

/** 管理者（管理サイトにログインできる人）。利用者（users）とは別に持つ。最初の 1 人はシードで入れる */
export const admins = mysqlTable(
  'admins',
  {
    /** 管理者ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** Google のメールアドレス（ログインのとき、Google で確かめたメールアドレスと照らし合わせる） */
    email: varchar('email', { length: 255 }).notNull(),
    /** 名前（ログインのとき、Google のプロフィールの名前で更新する） */
    name: varchar('name', { length: 100 }),
    /** Google のプロフィールのアバター画像の URL（ログインのとき更新する） */
    avatarUrl: varchar('avatar_url', { length: 2048 }),
    /** 最終ログイン日時 */
    lastLoginAt: jstDatetime('last_login_at'),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [uniqueIndex('uq_admins_email').on(t.email)],
);
