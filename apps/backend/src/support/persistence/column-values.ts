import { getTableColumns, type InferInsertModel, type Table } from 'drizzle-orm';

/**
 * エンティティの、テーブルの列と同じ名前のプロパティを、登録・更新の値にする（エンティティ → モデルの詰め替え）。
 * excludes の列（自動採番の ID・変えない列など）は含めない。
 */
export function columnValues<T extends Table>(
  table: T,
  entity: object,
  excludes: readonly string[] = ['id'],
): InferInsertModel<T> {
  const columns = getTableColumns(table);
  return Object.fromEntries(
    Object.entries(entity).filter(([key]) => Object.hasOwn(columns, key) && !excludes.includes(key)),
  ) as InferInsertModel<T>;
}
