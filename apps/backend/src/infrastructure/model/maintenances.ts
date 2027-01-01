/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください
import { sql } from 'drizzle-orm';
import { bigint, foreignKey, index, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

import { staffs } from './staffs';
import { jstDatetime } from './types';

/** メンテナンス（予約・履歴）。状態（開始前・メンテナンス中・終了・取り消し）は列に持たず、今の時刻と日時の列から決める。予約の時刻になれば、そのまま開始・終了する */
export const maintenances = mysqlTable(
  'maintenances',
  {
    /** メンテナンスID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** 開始日時（すぐに開始したときは、開始した日時） */
    startAt: jstDatetime('start_at').notNull(),
    /** 終了の予定の日時（解除するまで続けるときは null） */
    endAt: jstDatetime('end_at'),
    /** 解除した日時（管理サイトで解除したときだけ。終了の予定の日時を過ぎて終わったときは null） */
    endedAt: jstDatetime('ended_at'),
    /** 予約を取り消した日時（取り消していなければ null） */
    cancelledAt: jstDatetime('cancelled_at'),
    /** スマホアプリに出す文言 */
    message: varchar('message', { length: 200 }).notNull(),
    /** 開始・予約した管理サイトのアカウントのID（アカウントは論理削除のため、消えない） */
    createdStaffId: bigint('created_staff_id', { mode: 'number' }).notNull(),
    /** 開始・予約した日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    index('ix_maintenances_start').on(t.startAt),
    index('ix_maintenances_created_staff').on(t.createdStaffId),
    foreignKey({ name: 'fk_maintenances_created_staff', columns: [t.createdStaffId], foreignColumns: [staffs.id] }),
  ],
);
