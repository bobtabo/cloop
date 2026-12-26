/** リポジトリのメソッドが探すのに使う、Condition の項目（指定が無ければ誤り。すべての行を読む・ロックするのを防ぐ）。 */
export function conditionField<T>(value: T | null, name: string): T {
  if (value === null) throw new Error(`検索条件の ${name} がありません`);
  return value;
}
