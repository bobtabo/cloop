// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { sql } from 'drizzle-orm';
import { bigint, char, foreignKey, index, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';

import { users } from './users';
import { jstDatetime } from './types';

/** リフレッシュトークン（#28）。値はハッシュだけを持つ。使うたびに新しいものに置き換え、使用済みのものが再び使われたら同じ系列をすべて無効にする */
export const refreshTokens = mysqlTable(
  'refresh_tokens',
  {
    /** リフレッシュトークンID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** 系列の ID（ログインごとに作り、置き換えても引き継ぐ。UUID） */
    familyId: varchar('family_id', { length: 36 }).notNull(),
    /** リフレッシュトークンのハッシュ（SHA-256 の 16 進数） */
    tokenHash: char('token_hash', { length: 64 }).notNull(),
    /** ログインに使ったプロバイダー（マイページの「ログイン中のプロバイダー」の判定に使う）。区分値（値は共通パッケージの区分値の定義で定める） */
    provider: varchar('provider', { length: 20 }).notNull(),
    /** 有効期限 */
    expiresAt: jstDatetime('expires_at').notNull(),
    /** 使用日時（置き換えたとき。NULL なら未使用） */
    usedAt: jstDatetime('used_at'),
    /** 無効にした日時（ログアウト・再使用の検知） */
    revokedAt: jstDatetime('revoked_at'),
    /** 発行日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    uniqueIndex('uq_refresh_tokens_token_hash').on(t.tokenHash),
    index('idx_refresh_tokens_user_family').on(t.userId, t.familyId),
    foreignKey({ name: 'fk_refresh_tokens_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);
