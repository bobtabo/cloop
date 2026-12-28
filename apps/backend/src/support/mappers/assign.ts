/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { camelCase } from './case';

export type AssignOptions = {
  /** 項目名の読み替え（変換元 → 変換先）。 */
  convert?: Readonly<Record<string, string>>;
  /** 写さない項目（変換元の名前）。 */
  excludes?: readonly string[];
};

/**
 * values の項目を、target の同じ名前のプロパティに写します（レイヤー間の詰め替え）。
 * - target が持つプロパティ（クラスで宣言したもの）だけに写します。
 *   持たない項目は無視します
 * - 同じ名前が無ければ、キャメルケースにした名前に写します（スネークケースのリクエスト・行を写せます）
 * - 値が undefined の項目は写しません（省略は「そのまま」）
 *
 * @param target - 写し先
 * @param values - 写す値
 * @param options - 除く項目・名前の読み替え
 * @returns target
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

/**
 * オブジェクトのプロパティを、項目名と値の組にします（excludes の項目は除きます）。
 *
 * @param source - 元のオブジェクト
 * @param excludes - 除く項目
 * @returns 項目名と値の組
 */
export function attributes(source: object, excludes: readonly string[] = []): Record<string, unknown> {
  return Object.fromEntries(Object.entries(source).filter(([key]) => !excludes.includes(key)));
}
