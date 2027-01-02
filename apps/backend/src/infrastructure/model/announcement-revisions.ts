/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください
import { sql } from 'drizzle-orm';
import { bigint, foreignKey, index, int, json, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';

import { announcements } from './announcements';
import { staffs } from './staffs';
import { jstDatetime } from './types';

/** お知らせの改定履歴。登録・更新のたびに、その版の内容を残す（変えない） */
export const announcementRevisions = mysqlTable(
  'announcement_revisions',
  {
    /** 改定履歴ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** お知らせID */
    announcementId: bigint('announcement_id', { mode: 'number' }).notNull(),
    /** 版（1 から始まる連番） */
    revision: int('revision').notNull(),
    /** その版のタイトル */
    title: varchar('title', { length: 100 }).notNull(),
    /** その版の本文 */
    body: json('body').notNull(),
    /** その版の公開開始日時（下書きは null） */
    publishStartAt: jstDatetime('publish_start_at'),
    /** その版の公開終了日時（無期限は null） */
    publishEndAt: jstDatetime('publish_end_at'),
    /** その版を保存した管理サイトのアカウントのID */
    staffId: bigint('staff_id', { mode: 'number' }).notNull(),
    /** その版を保存した日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    uniqueIndex('uq_announcement_revisions_revision').on(t.announcementId, t.revision),
    index('ix_announcement_revisions_staff').on(t.staffId),
    foreignKey({
      name: 'fk_announcement_revisions_announcement',
      columns: [t.announcementId],
      foreignColumns: [announcements.id],
    }).onDelete('cascade'),
    foreignKey({ name: 'fk_announcement_revisions_staff', columns: [t.staffId], foreignColumns: [staffs.id] }),
  ],
);
