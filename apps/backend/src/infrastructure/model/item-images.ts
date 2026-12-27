/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { sql } from 'drizzle-orm';
import { bigint, foreignKey, mysqlTable, tinyint, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';

import { items } from './items';
import { jstDatetime } from './types';

/** アイテムの画像。一覧・詳細で表示する。1 アイテムに複数枚 */
export const itemImages = mysqlTable(
  'item_images',
  {
    /** 画像ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** アイテムID */
    itemId: bigint('item_id', { mode: 'number' }).notNull(),
    /** 画像の保存先のキー（S3 のオブジェクトキー） */
    storageKey: varchar('storage_key', { length: 255 }).notNull(),
    /** 表示順（0 が一覧に表示する代表画像） */
    sortOrder: tinyint('sort_order').notNull().default(0),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    uniqueIndex('uq_item_images_item_order').on(t.itemId, t.sortOrder),
    foreignKey({ name: 'fk_item_images_item', columns: [t.itemId], foreignColumns: [items.id] }).onDelete('cascade'),
  ],
);
