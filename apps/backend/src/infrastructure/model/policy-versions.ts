/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// このファイルは schema.dbml から生成しています。直接編集しないでください
import { sql } from 'drizzle-orm';
import { bigint, date, foreignKey, index, int, json, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';

import { staffs } from './staffs';
import { jstDatetime } from './types';

/** 利用規約・プライバシーポリシーの版。状態（下書き・適用予定・適用中・過去の版）は列に持たず、今日（日本時間）と適用開始日から決める。適用開始日が null なら下書き（種類ごとに 1 つだけ）、今日以前で最も新しい版が適用中 */
export const policyVersions = mysqlTable(
  'policy_versions',
  {
    /** 版ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** 種類。区分値（terms・privacy、値は共通パッケージの区分値の定義で定める） */
    kind: varchar('kind', { length: 20 }).notNull(),
    /** 版の番号（種類ごとに 1 から始まる連番） */
    number: int('number').notNull(),
    /** 変更の概要 */
    summary: varchar('summary', { length: 200 }).notNull(),
    /** 本文（Tiptap の JSON の文書。画像はアップロードした key で持つ） */
    body: json('body').notNull(),
    /** 適用開始日（日本時間。下書きは null。公開したら変えない） */
    effectiveOn: date('effective_on', { mode: 'string' }),
    /** 公開した管理サイトのアカウントのID（下書きは null） */
    publishedStaffId: bigint('published_staff_id', { mode: 'number' }),
    /** 公開した日時（下書きは null） */
    publishedAt: jstDatetime('published_at'),
    /** 下書きを作った管理サイトのアカウントのID */
    createdStaffId: bigint('created_staff_id', { mode: 'number' }).notNull(),
    /** 最後に更新した管理サイトのアカウントのID */
    updatedStaffId: bigint('updated_staff_id', { mode: 'number' }).notNull(),
    /** 楽観排他ロックのバージョン（更新のたびに 1 増やす） */
    version: int('version').notNull().default(0),
    /** 作成日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    uniqueIndex('uq_policy_versions_number').on(t.kind, t.number),
    index('ix_policy_versions_effective').on(t.kind, t.effectiveOn),
    index('ix_policy_versions_published_staff').on(t.publishedStaffId),
    index('ix_policy_versions_created_staff').on(t.createdStaffId),
    index('ix_policy_versions_updated_staff').on(t.updatedStaffId),
    foreignKey({
      name: 'fk_policy_versions_published_staff',
      columns: [t.publishedStaffId],
      foreignColumns: [staffs.id],
    }),
    foreignKey({ name: 'fk_policy_versions_created_staff', columns: [t.createdStaffId], foreignColumns: [staffs.id] }),
    foreignKey({ name: 'fk_policy_versions_updated_staff', columns: [t.updatedStaffId], foreignColumns: [staffs.id] }),
  ],
);
