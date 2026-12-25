import { and, eq, type SQL, sql } from 'drizzle-orm';
import type { MySqlColumn, MySqlTable } from 'drizzle-orm/mysql-core';

import { ConflictError, NotFoundError } from '../../domain/error';
import type { Executor } from './database';

/** 楽観排他ロックの対象のテーブル（version・updated_at を持つ。#20・#31）。 */
type VersionedTable = MySqlTable & {
  version: MySqlColumn;
  updatedAt: MySqlColumn;
};

type ResultHeader = { affectedRows: number };

/**
 * 楽観排他ロックで更新する（#31・#33）。
 * - `version` が一致したときだけ更新し、`version` を 1 増やし、`updated_at` を現在日時にする
 * - 更新できなかったら、行があれば 409（version_conflict）、無ければ 404（not_found）にする
 * where には必ずユーザー ID の条件を含める（ほかのユーザーの行は「無い」と同じ扱いにする。#29）。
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
