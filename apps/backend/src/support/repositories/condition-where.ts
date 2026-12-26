import { and, type Column, eq, getTableColumns, inArray, type SQL, type Table } from 'drizzle-orm';

export type ConditionWhereOptions = {
  /** Condition の項目名の読み替え（例：ids → id。配列は「いずれか」）。 */
  convert?: Readonly<Record<string, string>>;
  /** Condition の項目のほかに AND でつなぐ条件（キーワード・論理削除など）。 */
  extra?: readonly SQL[];
};

/** Condition の、テーブルの列と同じ名前の項目のうち、指定したもの（null 以外）。 */
function columnEntries(table: Table, condition: object, convert: Readonly<Record<string, string>> = {}) {
  const columns: Record<string, Column> = getTableColumns(table);
  return Object.entries(condition).flatMap(([key, value]): [Column, unknown][] => {
    const column = columns[convert[key] ?? key];
    return column && value !== null && value !== undefined ? [[column, value]] : [];
  });
}

/**
 * Condition の、テーブルの列と同じ名前の項目のうち、指定したもの（null 以外）すべてで絞る条件。配列は IN、それ以外は等しい。
 * 列にない項目（並び替え・ページなど）は使わない。
 * 列の項目の指定が 1 つも無ければ誤り（すべての行を読む・消す・ロックするのを防ぐ）。
 */
export function conditionWhere(table: Table, condition: object, options: ConditionWhereOptions = {}): SQL {
  const filters = columnEntries(table, condition, options.convert).map(([column, value]) =>
    Array.isArray(value) ? inArray(column, [...(value as unknown[])]) : eq(column, value),
  );
  if (filters.length === 0) throw new Error('検索条件がありません');
  return and(...filters, ...(options.extra ?? []))!;
}

/** 配列の項目が空（いずれにも当たらない）か。空の IN は書けないため、問い合わせずに空の結果にする。 */
export const matchesNothing = (condition: object): boolean =>
  Object.values(condition).some((value) => Array.isArray(value) && value.length === 0);
