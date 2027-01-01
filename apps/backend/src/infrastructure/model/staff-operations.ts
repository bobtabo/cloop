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

/** 管理サイトのアカウントへの操作の記録（承認・拒否・権限の変更・削除・再申請の許可）。承認履歴の画面に出す */
export const staffOperations = mysqlTable(
  'staff_operations',
  {
    /** 記録ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** 操作されたアカウントのID */
    staffId: bigint('staff_id', { mode: 'number' }).notNull(),
    /** 操作。区分値（approved・rejected・role_changed・deleted・reapply_allowed、値は共通パッケージの区分値の定義で定める） */
    operation: varchar('operation', { length: 20 }).notNull(),
    /** 変える前の権限（権限の変更のときだけ）。区分値（値は共通パッケージの区分値の定義で定める） */
    fromRole: varchar('from_role', { length: 20 }),
    /** 変えたあとの権限（権限の変更のときだけ）。区分値（値は共通パッケージの区分値の定義で定める） */
    toRole: varchar('to_role', { length: 20 }),
    /** 操作したアカウントのID（最初の Administrator の登録のコマンドは null） */
    operatorStaffId: bigint('operator_staff_id', { mode: 'number' }),
    /** 操作した場所。区分値（admin_site・slack・bootstrap、値は共通パッケージの区分値の定義で定める） */
    channel: varchar('channel', { length: 20 }).notNull(),
    /** 操作日時 */
    operatedAt: jstDatetime('operated_at').notNull(),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    index('ix_staff_operations_staff').on(t.staffId),
    index('ix_staff_operations_operator').on(t.operatorStaffId),
    index('ix_staff_operations_operated').on(t.operatedAt),
    foreignKey({ name: 'fk_staff_operations_staff', columns: [t.staffId], foreignColumns: [staffs.id] }).onDelete(
      'cascade',
    ),
    foreignKey({
      name: 'fk_staff_operations_operator',
      columns: [t.operatorStaffId],
      foreignColumns: [staffs.id],
    }).onDelete('set null'),
  ],
);
