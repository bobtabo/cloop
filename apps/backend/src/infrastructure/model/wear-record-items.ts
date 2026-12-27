/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { bigint, foreignKey, index, mysqlTable, primaryKey, varchar } from 'drizzle-orm/mysql-core';

import { items } from './items';
import { wearRecords } from './wear-records';

/** 着用したアイテム。記録した時点のアイテム名・カテゴリー・代表画像を保持する。着用履歴とアイテムは同じユーザーのものに限る（複合外部キー） */
export const wearRecordItems = mysqlTable(
  'wear_record_items',
  {
    /** 着用履歴ID */
    wearRecordId: bigint('wear_record_id', { mode: 'number' }).notNull(),
    /** アイテムID（論理削除済みのアイテムも参照する） */
    itemId: bigint('item_id', { mode: 'number' }).notNull(),
    /** ユーザーID（着用履歴とアイテムの所有者を一致させるための複合外部キーに使う） */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** 記録時点のアイテム名 */
    itemName: varchar('item_name', { length: 100 }).notNull(),
    /** 記録時点のカテゴリー。区分値（値は共通パッケージの区分値の定義で定める） */
    itemCategory: varchar('item_category', { length: 20 }).notNull(),
    /** 記録時点の代表画像の保存先のキー（S3 のオブジェクトキー）。アイテムの写真を差し替えても、着用履歴から参照される画像は削除しない */
    itemImageKey: varchar('item_image_key', { length: 255 }),
  },
  (t) => [
    primaryKey({ columns: [t.wearRecordId, t.itemId] }),
    index('idx_wear_record_items_item').on(t.itemId),
    foreignKey({
      name: 'fk_wear_record_items_record',
      columns: [t.wearRecordId, t.userId],
      foreignColumns: [wearRecords.id, wearRecords.userId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_wear_record_items_item',
      columns: [t.itemId, t.userId],
      foreignColumns: [items.id, items.userId],
    }).onDelete('cascade'),
  ],
);
