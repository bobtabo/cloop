/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { and, eq, type SQL, sql } from 'drizzle-orm';
import type { MySqlColumn, MySqlTable } from 'drizzle-orm/mysql-core';

import { ConflictError } from '../../errors/conflict-error';
import { NotFoundError } from '../../errors/not-found-error';
import type { Executor } from './database';

/** 楽観排他ロックの対象のテーブル（version・updated_at を持つ。#20・#31）。 */
type VersionedTable = MySqlTable & {
  version: MySqlColumn;
  updatedAt: MySqlColumn;
};

type ResultHeader = { affectedRows: number };

/**
 * 楽観排他ロックで更新します（#31・#33）。
 *
 * - `version` が一致したときだけ更新し、`version` を 1 増やし、`updated_at` を現在日時にします
 * - 更新できなかったら、行があれば 409（version_conflict）、無ければ 404（not_found）にします
 *
 * where には、必ずユーザー ID の条件を含めます（ほかのユーザーの行は「無い」と同じ扱いにします。#29）。
 *
 * @param executor - クエリの投げ先
 * @param table - テーブル
 * @param options - 更新する行の条件・更新前のバージョン・更新する値
 * @throws ConflictError version が違うとき
 * @throws NotFoundError 行が無いとき
 */
export async function updateWithVersion<T extends VersionedTable>(
  executor: Executor,
  table: T,
  options: { where: SQL; version: number; set: Partial<T['$inferInsert']> },
): Promise<void> {
  const [header] = (await executor
    .update(table)
    .set({
      ...options.set,
      version: sql`${table.version} + 1`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    } as T['$inferInsert'])
    .where(and(options.where, eq(table.version, options.version)))) as unknown as [ResultHeader];
  if (header.affectedRows > 0) {
    return;
  }
  const [row] = await executor
    .select({ version: table.version })
    .from(table as MySqlTable)
    .where(options.where)
    .limit(1);
  throw row ? new ConflictError('version_conflict') : new NotFoundError();
}

/**
 * 楽観排他ロックで物理削除します（#31・#33）。
 *
 * `version` が一致したときだけ削除し、削除できなかったら、行があれば 409（version_conflict）、無ければ 404（not_found）にします。
 * where には、必ずユーザー ID の条件を含めます（#29）。
 *
 * @param executor - クエリの投げ先
 * @param table - テーブル
 * @param options - 削除する行の条件・削除前のバージョン
 * @throws ConflictError version が違うとき
 * @throws NotFoundError 行が無いとき
 */
export async function deleteWithVersion<T extends VersionedTable>(
  executor: Executor,
  table: T,
  options: { where: SQL; version: number },
): Promise<void> {
  const [header] = (await executor
    .delete(table)
    .where(and(options.where, eq(table.version, options.version)))) as unknown as [ResultHeader];
  if (header.affectedRows > 0) {
    return;
  }
  const [row] = await executor
    .select({ version: table.version })
    .from(table as MySqlTable)
    .where(options.where)
    .limit(1);
  throw row ? new ConflictError('version_conflict') : new NotFoundError();
}
