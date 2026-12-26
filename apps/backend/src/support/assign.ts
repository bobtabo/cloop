import { camelCase } from './case';

export type AssignOptions = {
  /** 項目名の読み替え（変換元 → 変換先）。 */
  convert?: Readonly<Record<string, string>>;
  /** 写さない項目（変換元の名前）。 */
  excludes?: readonly string[];
};

/**
 * values の項目を、target の同じ名前のプロパティに写して target を返す（レイヤー間の詰め替え）。
 * - target が持つプロパティ（クラスで宣言したもの）だけに写す。持たない項目は無視する
 * - 同じ名前が無ければ、キャメルケースにした名前に写す（スネークケースのリクエスト・行を写せる）
 * - 値が undefined の項目は写さない（省略は「そのまま」）
 */
export function assign<T extends object>(target: T, values: object, options: AssignOptions = {}): T {
  const record = target as Record<string, unknown>;
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || options.excludes?.includes(key)) continue;
    const name = options.convert?.[key] ?? key;
    const property = Object.hasOwn(target, name) ? name : camelCase(name);
    if (Object.hasOwn(target, property)) record[property] = value;
  }
  return target;
}

/** オブジェクトのプロパティを、項目名と値の組にする（excludes の項目は除く）。 */
export function attributes(source: object, excludes: readonly string[] = []): Record<string, unknown> {
  return Object.fromEntries(Object.entries(source).filter(([key]) => !excludes.includes(key)));
}
