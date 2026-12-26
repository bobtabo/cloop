/** DB の区分値を型に合わせる（区分値の外の値は、DB の不整合としてエラーにする）。 */
export function enumOrNull<T extends string>(
  guard: { is: (value: unknown) => value is T },
  value: string | null,
  column: string,
): T | null {
  if (value === null) return null;
  if (!guard.is(value)) throw new Error(`${column} が区分値ではありません: ${value}`);
  return value;
}

/** 必須の区分値。 */
export function enumOf<T extends string>(
  guard: { is: (value: unknown) => value is T },
  value: string,
  column: string,
): T {
  return enumOrNull(guard, value, column) as T;
}
