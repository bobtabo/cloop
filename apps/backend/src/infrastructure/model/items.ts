/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  date,
  foreignKey,
  index,
  int,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

import { users } from './users';
import { jstDatetime } from './types';

/** アイテム（クローゼットの服）。削除は論理削除で、着用履歴からは削除後も参照する */
export const items = mysqlTable(
  'items',
  {
    /** アイテムID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** アイテム名 */
    name: varchar('name', { length: 100 }).notNull(),
    /** お気に入り（#1） */
    isFavorite: boolean('is_favorite').notNull().default(false),
    /** カテゴリー。区分値（値は共通パッケージの区分値の定義で定める） */
    category: varchar('category', { length: 20 }).notNull(),
    /** カラー。区分値（値は共通パッケージの区分値の定義で定める） */
    color: varchar('color', { length: 20 }),
    /** 柄（#1 の候補。画面は未実装） */
    pattern: varchar('pattern', { length: 50 }),
    /** 素材 */
    material: varchar('material', { length: 100 }),
    /** 生地の厚さ（#1 の候補。画面は未実装）。区分値（値は共通パッケージの区分値の定義で定める） */
    thickness: varchar('thickness', { length: 20 }),
    /** サイズ（#1 の候補。画面は未実装） */
    size: varchar('size', { length: 20 }),
    /** ブランド */
    brand: varchar('brand', { length: 100 }),
    /** 購入価格（円）。ユーザーが入力する。外部サービスの販売価格とは別 */
    purchasePrice: int('purchase_price'),
    /** 購入日。ユーザーが入力する */
    purchaseDate: date('purchase_date', { mode: 'string' }),
    /** 購入ショップ（#1 の候補。画面は未実装） */
    purchaseShop: varchar('purchase_shop', { length: 100 }),
    /** メモ（#1 の候補。画面は未実装） */
    memo: text('memo'),
    /** 削除日時（論理削除） */
    deletedAt: jstDatetime('deleted_at'),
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
    index('idx_items_user_category').on(t.userId, t.deletedAt, t.category),
    uniqueIndex('uq_items_id_user').on(t.id, t.userId),
    foreignKey({ name: 'fk_items_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);
