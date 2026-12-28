/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * スネークケースの名前をキャメルケースにします（例：purchase_date → purchaseDate）。
 *
 * @param name - 名前
 * @returns キャメルケースの名前
 */
export const camelCase = (name: string): string => name.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

/**
 * キャメルケースの名前をスネークケースにします（例：purchaseDate → purchase_date）。
 *
 * @param name - 名前
 * @returns スネークケースの名前
 */
export const snakeCase = (name: string): string => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/**
 * 値が、入れ子を変換するオブジェクト（配列・日時・null を除く）かを判定します。
 *
 * @param value - 値
 * @returns 変換するオブジェクトなら true
 */
const isPlainObject = (value: unknown): value is object =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date);

/** スネークケースにしたオブジェクトの型（項目名だけを変える、日時は文字列）。 */
export type SnakeCase<T> = T extends Date
  ? string
  : T extends readonly (infer U)[]
    ? SnakeCase<U>[]
    : T extends object
      ? { [K in keyof T as K extends string ? SnakeKey<K> : K]: SnakeCase<T[K]> }
      : T;
type SnakeKey<K extends string> = K extends `${infer H}${infer R}`
  ? `${H extends Uppercase<H> ? (H extends Lowercase<H> ? H : `_${Lowercase<H>}`) : H}${SnakeKey<R>}`
  : K;

export type ToSnakeCaseOptions = {
  /** 日時の文字列の形（既定は ISO 8601）。 */
  formatDate?: (date: Date) => string;
  /** 値の中の項目名を変えない項目（外部サービスのフォームの項目など）。 */
  keep?: readonly string[];
};

/**
 * API の応答の形にします（値オブジェクト → Response の詰め替え）。
 * 項目名をスネークケースにし、日時は文字列にします（入れ子・配列の中も）。
 * undefined の項目は含めません。
 *
 * @param value - 値オブジェクト
 * @param options - 日時の書き方・そのまま残す項目
 * @returns API の応答の形の値
 */
export function toSnakeCase<T>(value: T, options: ToSnakeCaseOptions = {}): SnakeCase<T> {
  const formatDate = options.formatDate ?? ((date: Date) => date.toISOString());
  const convert = (item: unknown): unknown => {
    if (item instanceof Date) return formatDate(item);
    if (Array.isArray(item)) return item.map(convert);
    if (!isPlainObject(item)) return item;
    return Object.fromEntries(
      Object.entries(item)
        .filter(([, field]) => field !== undefined)
        .map(([key, field]) => [snakeCase(key), options.keep?.includes(key) ? field : convert(field)]),
    );
  };
  return convert(value) as SnakeCase<T>;
}
