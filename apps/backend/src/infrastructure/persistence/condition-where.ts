import { and, type Column, eq, inArray, type SQL } from 'drizzle-orm';

/** Condition の項目と列の組（値が null の項目は絞らない。配列は「いずれか」）。 */
export type ConditionEntry = readonly [Column, unknown];

/** Condition の指定した項目（null 以外）の条件。配列は IN、それ以外は等しい。 */
export function conditionFilters(entries: readonly ConditionEntry[]): SQL[] {
  return entries.flatMap(([column, value]): SQL[] => {
    if (value === null) return [];
    if (Array.isArray(value)) return [inArray(column, [...(value as unknown[])])];
    return [eq(column, value)];
  });
}

/**
 * Condition の指定した項目（null 以外）と、ほかの条件（extra）を AND でつなぐ。
 * Condition の項目の指定が 1 つも無ければ誤り（すべての行を読む・消す・ロックするのを防ぐ）。
 */
export function conditionWhere(entries: readonly ConditionEntry[], extra: readonly SQL[] = []): SQL {
  const filters = conditionFilters(entries);
  if (filters.length === 0) throw new Error('検索条件がありません');
  return and(...filters, ...extra)!;
}

/** 配列の条件が空（いずれにも当たらない）か。 */
export const matchesNothing = (entries: readonly ConditionEntry[]): boolean =>
  entries.some(([, value]) => Array.isArray(value) && value.length === 0);
