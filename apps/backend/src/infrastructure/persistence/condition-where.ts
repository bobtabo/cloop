import { and, type Column, eq, type SQL } from 'drizzle-orm';

/**
 * コンディションの、指定した項目（null 以外）を等しい条件にして AND でつなぐ。
 * 1 つも指定が無ければ誤り（すべての行を読む・ロックするのを防ぐ）。
 */
export function conditionWhere(entries: readonly (readonly [Column, unknown])[]): SQL {
  const filters = entries.filter(([, value]) => value !== null).map(([column, value]) => eq(column, value));
  if (filters.length === 0) throw new Error('検索条件がありません');
  return and(...filters)!;
}
