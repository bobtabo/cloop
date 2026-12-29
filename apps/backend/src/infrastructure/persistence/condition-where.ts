/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { and, type Column, eq, getTableColumns, inArray, type SQL, type Table } from 'drizzle-orm';

export type ConditionWhereOptions = {
  /** Condition の項目名の読み替え（例：ids → id、配列は「いずれか」）。 */
  convert?: Readonly<Record<string, string>>;
  /** Condition の項目のほかに AND でつなぐ条件（キーワード・論理削除など）。 */
  extra?: readonly SQL[];
};

/**
 * Condition の、テーブルの列と同じ名前の項目のうち、指定したもの（null 以外）を取り出します。
 *
 * @param table - テーブル
 * @param condition - 検索条件
 * @param convert - 項目名から列の名前への読み替え
 * @returns 列と値の組
 */
function columnEntries(table: Table, condition: object, convert: Readonly<Record<string, string>> = {}) {
  const columns: Record<string, Column> = getTableColumns(table);
  return Object.entries(condition).flatMap(([key, value]): [Column, unknown][] => {
    const column = columns[convert[key] ?? key];
    return column && value !== null && value !== undefined ? [[column, value]] : [];
  });
}

/**
 * Condition の、テーブルの列と同じ名前の項目のうち、指定したもの（null 以外）すべてで絞る条件を作ります。
 * 配列は IN、それ以外は等しいで絞ります。
 * 列にない項目（並び替え・ページなど）は使いません。
 *
 * @param table - テーブル
 * @param condition - 検索条件
 * @param options - 項目名の読み替え・足す条件
 * @returns WHERE の条件
 * @throws Error 列の項目の指定が 1 つも無いとき（すべての行を読む・消す・ロックするのを防ぐ）
 */
export function conditionWhere(table: Table, condition: object, options: ConditionWhereOptions = {}): SQL {
  const filters = columnEntries(table, condition, options.convert).map(([column, value]) =>
    Array.isArray(value) ? inArray(column, [...(value as unknown[])]) : eq(column, value),
  );
  if (filters.length === 0) throw new Error('検索条件がありません');
  return and(...filters, ...(options.extra ?? []))!;
}

/**
 * 配列の項目が空（いずれにも当たらない）かを判定します。
 * 空の IN は書けないため、問い合わせずに空の結果にします。
 *
 * @param condition - 検索条件
 * @returns 空の配列の項目があれば true
 */
/**
 * 検索条件に、テーブルの列の条件（null 以外）があるかを返します。
 * 条件の無い一覧（すべて）を、`conditionWhere` を通さずに検索するときに使います。
 *
 * @param table - Drizzle のテーブル
 * @param condition - 検索条件
 * @returns 列の条件があれば true
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export const hasColumnConditions = (table: Table, condition: object): boolean =>
  columnEntries(table, condition).length > 0;

export const matchesNothing = (condition: object): boolean =>
  Object.values(condition).some((value) => Array.isArray(value) && value.length === 0);
