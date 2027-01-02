/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください
import { sql } from 'drizzle-orm';
import { bigint, boolean, index, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';

import { jstDatetime } from './types';

/** 管理サイトのアカウント（サービス提供者）。利用者（users）とは別に持つ。初回ログインで権限 guest・利用状態 pending で登録する */
export const staffs = mysqlTable(
  'staffs',
  {
    /** アカウントID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** Google の利用者 ID（ID トークンの sub）。アカウントはこれで見分ける */
    googleUserId: varchar('google_user_id', { length: 255 }).notNull(),
    /** Google が確かめたメールアドレス（ログインのとき更新する。Slack の承認者の確認にも使う） */
    email: varchar('email', { length: 255 }).notNull(),
    /** 名前（ログインのとき、Google のプロフィールの名前で更新する） */
    name: varchar('name', { length: 100 }),
    /** Google のプロフィールのアバター画像の URL（ログインのとき更新する） */
    avatarUrl: varchar('avatar_url', { length: 2048 }),
    /** 権限。区分値（guest・operator・administrator、値は共通パッケージの区分値の定義で定める） */
    role: varchar('role', { length: 20 }).notNull().default('guest'),
    /** 利用状態。区分値（pending・active・rejected、値は共通パッケージの区分値の定義で定める） */
    status: varchar('status', { length: 20 }).notNull().default('pending'),
    /** 最終ログイン日時 */
    lastLoginAt: jstDatetime('last_login_at'),
    /** 登録日時（利用申請の日時） */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 拒否したアカウントに、再申請を許可したか（次のログインで利用申請中に戻し、false にする） */
    reapplyAllowed: boolean('reapply_allowed').notNull().default(false),
    /** 削除日時（論理削除。退職したメンバーなど。削除したアカウントは一覧に出さず、ログインさせない） */
    deletedAt: jstDatetime('deleted_at'),
    /** 利用申請を通知したチャット（Slack）のチャンネルの ID（通知していなければ null） */
    approvalMessageChannel: varchar('approval_message_channel', { length: 50 }),
    /** 利用申請を通知したチャットのメッセージの ID（Slack の ts）。管理サイトで承認・拒否・削除したとき、このメッセージを書き換える */
    approvalMessageId: varchar('approval_message_id', { length: 50 }),
  },
  (t) => [
    uniqueIndex('uq_staffs_google_user').on(t.googleUserId),
    index('ix_staffs_email').on(t.email),
    index('ix_staffs_status_created').on(t.status, t.createdAt),
  ],
);
