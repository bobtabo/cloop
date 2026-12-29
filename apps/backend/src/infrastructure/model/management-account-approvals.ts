/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください
import { sql } from 'drizzle-orm';
import { bigint, foreignKey, index, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

import { managementAccounts } from './management-accounts';
import { jstDatetime } from './types';

/** 管理サイトのアカウントの利用承認の記録 */
export const managementAccountApprovals = mysqlTable(
  'management_account_approvals',
  {
    /** 記録ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** 承認・拒否したアカウントのID */
    managementAccountId: bigint('management_account_id', { mode: 'number' }).notNull(),
    /** 結果。区分値（approved・rejected、値は共通パッケージの区分値の定義で定める） */
    result: varchar('result', { length: 20 }).notNull(),
    /** 承認者のアカウントID（最初の Administrator の登録のコマンドは null。承認者のアカウントを消したら null） */
    approverAccountId: bigint('approver_account_id', { mode: 'number' }),
    /** 操作した場所。区分値（admin_site・slack・bootstrap、値は共通パッケージの区分値の定義で定める） */
    channel: varchar('channel', { length: 20 }).notNull(),
    /** 承認日時 */
    decidedAt: jstDatetime('decided_at').notNull(),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    index('ix_management_account_approvals_account').on(t.managementAccountId),
    index('ix_management_account_approvals_approver').on(t.approverAccountId),
    foreignKey({
      name: 'fk_management_account_approvals_account',
      columns: [t.managementAccountId],
      foreignColumns: [managementAccounts.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_management_account_approvals_approver',
      columns: [t.approverAccountId],
      foreignColumns: [managementAccounts.id],
    }).onDelete('set null'),
  ],
);
