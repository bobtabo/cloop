/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { bigint, foreignKey, int, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

import { items } from './items';
import { jstDatetime } from './types';

/** 外部サービスから取得した商品情報。アイテムと 1 対 1（取得し直すと上書き） */
export const itemProducts = mysqlTable(
  'item_products',
  {
    /** アイテムID */
    itemId: bigint('item_id', { mode: 'number' }).notNull().primaryKey(),
    /** 外部サービス。区分値（値は共通パッケージの区分値の定義で定める） */
    service: varchar('service', { length: 20 }).notNull(),
    /** 外部サービスの商品識別子（楽天: itemCode、Yahoo!: code 等） */
    externalId: varchar('external_id', { length: 255 }).notNull(),
    /** 商品名 */
    productName: varchar('product_name', { length: 255 }).notNull(),
    /** 販売価格（円）。取得時点の価格で、購入価格とは限らない */
    price: int('price'),
    /** ショップ名 */
    shopName: varchar('shop_name', { length: 100 }),
    /** 商品ページの URL */
    url: varchar('url', { length: 2048 }).notNull(),
    /** 取得日時 */
    fetchedAt: jstDatetime('fetched_at').notNull(),
  },
  (t) => [
    foreignKey({ name: 'fk_item_products_item', columns: [t.itemId], foreignColumns: [items.id] }).onDelete('cascade'),
  ],
);
