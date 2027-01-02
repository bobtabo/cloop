/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください
import { sql } from 'drizzle-orm';
import { bigint, foreignKey, index, int, json, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

import { staffs } from './staffs';
import { jstDatetime } from './types';

/** お知らせ（最新の版）。状態（下書き・公開予定・公開中・公開終了）は列に持たず、今の時刻と公開期間の列から決める。公開開始日時が null なら下書き */
export const announcements = mysqlTable(
  'announcements',
  {
    /** お知らせID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** タイトル */
    title: varchar('title', { length: 100 }).notNull(),
    /** 本文（Tiptap の JSON の文書。画像はアップロードした key で持つ） */
    body: json('body').notNull(),
    /** 公開開始日時（下書きは null。すぐに公開したときは、公開した日時） */
    publishStartAt: jstDatetime('publish_start_at'),
    /** 公開終了日時（無期限は null） */
    publishEndAt: jstDatetime('publish_end_at'),
    /** 版（1 から始まる連番。更新のたびに 1 増やし、announcement_revisions に残す） */
    revision: int('revision').notNull().default(1),
    /** 登録した管理サイトのアカウントのID（アカウントは論理削除のため、消えない） */
    createdStaffId: bigint('created_staff_id', { mode: 'number' }).notNull(),
    /** 最後に更新した管理サイトのアカウントのID */
    updatedStaffId: bigint('updated_staff_id', { mode: 'number' }).notNull(),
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
    index('ix_announcements_updated').on(t.updatedAt),
    index('ix_announcements_publish_start').on(t.publishStartAt),
    index('ix_announcements_created_staff').on(t.createdStaffId),
    index('ix_announcements_updated_staff').on(t.updatedStaffId),
    foreignKey({ name: 'fk_announcements_created_staff', columns: [t.createdStaffId], foreignColumns: [staffs.id] }),
    foreignKey({ name: 'fk_announcements_updated_staff', columns: [t.updatedStaffId], foreignColumns: [staffs.id] }),
  ],
);
