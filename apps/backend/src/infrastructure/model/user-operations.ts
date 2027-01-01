/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください
import { sql } from 'drizzle-orm';
import { bigint, foreignKey, index, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

import { staffs } from './staffs';
import { users } from './users';
import { jstDatetime } from './types';

/** 管理サイトからの利用者への操作の記録（利用停止・停止解除・強制ログアウト）。退会したら利用者と一緒に物理削除する */
export const userOperations = mysqlTable(
  'user_operations',
  {
    /** 記録ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** 操作された利用者のユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** 操作。区分値（suspended・unsuspended・sessions_deleted、値は共通パッケージの区分値の定義で定める） */
    operation: varchar('operation', { length: 20 }).notNull(),
    /** 利用停止の理由（利用停止のときだけ。利用者には見せない） */
    reason: varchar('reason', { length: 500 }),
    /** 操作した管理サイトのアカウントのID（アカウントは論理削除のため、消えない） */
    operatorStaffId: bigint('operator_staff_id', { mode: 'number' }).notNull(),
    /** 操作日時 */
    operatedAt: jstDatetime('operated_at').notNull(),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    index('ix_user_operations_user_operated').on(t.userId, t.operatedAt),
    index('ix_user_operations_operator').on(t.operatorStaffId),
    foreignKey({ name: 'fk_user_operations_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete(
      'cascade',
    ),
    foreignKey({ name: 'fk_user_operations_operator', columns: [t.operatorStaffId], foreignColumns: [staffs.id] }),
  ],
);
