/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * DB の区分値を型に合わせます（区分値の外の値は、DB の不整合としてエラーにします）。
 *
 * @param guard - 区分値の定義
 * @param value - DB の値
 * @param column - 列の名前（エラーの説明）
 * @returns 区分値。
 * null なら null
 * @throws Error 区分値の外の値のとき
 */
export function enumOrNull<T extends string>(
  guard: { is: (value: unknown) => value is T },
  value: string | null,
  column: string,
): T | null {
  if (value === null) return null;
  if (!guard.is(value)) throw new Error(`${column} が区分値ではありません: ${value}`);
  return value;
}

/**
 * DB の必須の区分値を型に合わせます。
 *
 * @param guard - 区分値の定義
 * @param value - DB の値
 * @param column - 列の名前（エラーの説明）
 * @returns 区分値
 * @throws Error 区分値の外の値のとき
 */
export function enumOf<T extends string>(
  guard: { is: (value: unknown) => value is T },
  value: string,
  column: string,
): T {
  return enumOrNull(guard, value, column) as T;
}
