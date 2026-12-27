/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { sql } from 'drizzle-orm';
import { bigint, foreignKey, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';

import { users } from './users';
import { jstDatetime } from './types';

/** 認証プロバイダーの連携。1 ユーザーに複数のプロバイダーを紐付ける */
export const userProviders = mysqlTable(
  'user_providers',
  {
    /** 連携ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** プロバイダー。区分値（値は共通パッケージの区分値の定義で定める） */
    provider: varchar('provider', { length: 20 }).notNull(),
    /** プロバイダーのユーザー識別子（OpenID Connect の sub 等） */
    providerUserId: varchar('provider_user_id', { length: 255 }).notNull(),
    /** プロバイダーから取得したメールアドレス */
    email: varchar('email', { length: 255 }),
    /** プロバイダーから取得したアバター画像の URL（Amazon は取得できない） */
    avatarUrl: varchar('avatar_url', { length: 2048 }),
    /** 最終ログイン日時（マイページの「ログイン中のプロバイダー」の判定には使わない） */
    lastLoginAt: jstDatetime('last_login_at'),
    /** 連携日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    uniqueIndex('uq_user_providers_provider_user').on(t.provider, t.providerUserId),
    uniqueIndex('uq_user_providers_user_provider').on(t.userId, t.provider),
    foreignKey({ name: 'fk_user_providers_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);
