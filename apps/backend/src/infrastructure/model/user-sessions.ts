// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { sql } from 'drizzle-orm';
import { bigint, char, foreignKey, index, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';

import { users } from './users';
import { jstDatetime } from './types';

/** ログイン状態（#28）。ログインのときに認可サーバーが発行した JWT を、ハッシュで持つ。ログアウト・退会で削除する */
export const userSessions = mysqlTable(
  'user_sessions',
  {
    /** ログイン状態ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** JWT のハッシュ（SHA-256 の 16 進数）。認可サーバーは同じ会員に一定時間は同じ JWT を返すため、同じ JWT のログインは 1 行にまとめる */
    tokenHash: char('token_hash', { length: 64 }).notNull(),
    /** ログインに使ったプロバイダー（マイページの「ログイン中のプロバイダー」）。区分値（値は共通パッケージの区分値の定義で定める） */
    provider: varchar('provider', { length: 20 }).notNull(),
    /** 有効期限（使うたびに延ばす。JWT の有効期限とは関係しない） */
    expiresAt: jstDatetime('expires_at').notNull(),
    /** ログイン日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    uniqueIndex('uq_user_sessions_token_hash').on(t.tokenHash),
    index('idx_user_sessions_user').on(t.userId),
    foreignKey({ name: 'fk_user_sessions_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);
