/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import {
  AnnouncementStatus,
  ApprovalChannel,
  ApprovalResult,
  Category,
  Color,
  ExternalService,
  Feeling,
  Lifestyle,
  MaintenanceStatus,
  PolicyKind,
  PolicyVersionStatus,
  StaffOperationType,
  StaffStatus,
  StaffRole,
  Provider,
  Region,
  Scene,
  TemperatureTendency,
  Thickness,
  UserOperationType,
  UserStatus,
  WeatherCondition,
} from '../src';

/**
 * OpenAPI の中で見つけた enum。
 * name は項目名（プロパティ・パラメーター）またはスキーマ名。
 */
export type FoundEnum = { path: string; name: string; values: readonly unknown[] };

/**
 * 項目名と区分値の対応。
 * ここにない項目名の enum（並び順・ジョブの状態など）は、API の仕様で決めた値として照合しない。
 */
export const enumByName: Record<string, { readonly codes: readonly string[] }> = {
  category: Category,
  categories: Category,
  item_category: Category,
  color: Color,
  thickness: Thickness,
  service: ExternalService,
  scene: Scene,
  scenes: Scene,
  feeling: Feeling,
  weather_condition: WeatherCondition,
  region: Region,
  temperature_tendency: TemperatureTendency,
  lifestyle: Lifestyle,
  Provider: Provider,
  StaffRole: StaffRole,
  StaffStatus: StaffStatus,
  ApprovalResult: ApprovalResult,
  ApprovalChannel: ApprovalChannel,
  StaffOperationType: StaffOperationType,
  UserStatus: UserStatus,
  UserOperationType: UserOperationType,
  AnnouncementStatus: AnnouncementStatus,
  PolicyKind: PolicyKind,
  PolicyVersionStatus: PolicyVersionStatus,
  MaintenanceStatus: MaintenanceStatus,
};

/** OpenAPI のドキュメントから集めた結果。 */
export type Collected = {
  /** 見つけた enum。 */
  enums: FoundEnum[];
  /** 区分値に対応する項目なのに、enum（または $ref）が無いもの。 */
  missing: { path: string; name: string }[];
};

/**
 * 値がオブジェクトかを判定します。
 *
 * @param value - 値
 * @returns オブジェクトなら true
 */
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';

/**
 * 項目（またはその schema・items）に、enum か $ref があるかを判定します。
 *
 * @param node - 項目
 * @returns あれば true
 */
function hasEnumOrRef(node: unknown): boolean {
  if (!isRecord(node)) {
    return false;
  }
  return (
    Array.isArray(node.enum) || typeof node.$ref === 'string' || hasEnumOrRef(node.schema) || hasEnumOrRef(node.items)
  );
}

/**
 * OpenAPI のドキュメントから enum を集め、区分値に対応する項目に enum が付いているかを調べます。
 *
 * @param spec - OpenAPI のドキュメント
 * @returns 集めた enum と、enum の無い項目
 */
export function collectEnums(spec: unknown): Collected {
  const enums: FoundEnum[] = [];
  const missing: Collected['missing'] = [];
  const checkField = (node: unknown, path: string[], name: string): void => {
    if (name in enumByName && !hasEnumOrRef(node)) {
      missing.push({ path: path.join('.'), name });
    }
  };
  const walk = (node: unknown, path: string[], name: string): void => {
    if (Array.isArray(node)) {
      node.forEach((child, index) => {
        // パラメーターは name を項目名にする
        const isParameter = isRecord(child) && typeof child.name === 'string' && 'in' in child;
        const childPath = [...path, String(index)];
        if (isParameter) {
          checkField(child, childPath, child.name as string);
        }
        walk(child, childPath, isParameter ? (child.name as string) : name);
      });
      return;
    }
    if (!isRecord(node)) {
      return;
    }
    const record = node;
    if (Array.isArray(record.enum)) {
      enums.push({ path: path.join('.'), name, values: record.enum });
    }
    for (const [key, child] of Object.entries(record)) {
      // schema・items・allOf などの入れ物は項目名を引き継ぐ
      const parent = path[path.length - 1];
      const isFieldName = parent === 'properties' || parent === 'schemas';
      if (parent === 'properties') {
        checkField(child, [...path, key], key);
      }
      walk(child, [...path, key], isFieldName ? key : name);
    }
  };
  walk(spec, [], '');
  return { enums, missing };
}

/**
 * 集めた enum を区分値と照合し、食い違いを返します。
 * null（値がない）は照合から除きます。
 *
 * @param options - 集めた enum と、enum の無い項目
 * @returns 食い違いの一覧
 */
export function compareEnums({ enums, missing }: Collected): string[] {
  const errors: string[] = missing.map(({ path, name }) => `${path}（${name}）: enum がありません`);
  const used = new Set<string>();
  for (const { path, name, values } of enums) {
    const definition = enumByName[name];
    if (!definition) {
      continue;
    }
    used.add(name);
    const actual = values.filter((value) => value !== null).map(String);
    const missing = definition.codes.filter((code) => !actual.includes(code));
    const extra = actual.filter((value) => !definition.codes.includes(value));
    if (missing.length > 0 || extra.length > 0) {
      const detail = [
        missing.length > 0 ? `OpenAPI に無い: ${missing.join(', ')}` : '',
        extra.length > 0 ? `区分値に無い: ${extra.join(', ')}` : '',
      ].filter(Boolean);
      errors.push(`${path}（${name}）: ${detail.join(' / ')}`);
    }
  }
  // 照合の対応表にあるのに、OpenAPI で見つからない区分値は、対応表か OpenAPI の誤りとみなす
  const definitions = new Set(Object.values(enumByName));
  for (const definition of definitions) {
    const names = Object.keys(enumByName).filter((key) => enumByName[key] === definition);
    if (!names.some((key) => used.has(key))) {
      errors.push(`OpenAPI に ${names.join('・')} の enum が見つかりません`);
    }
  }
  return errors;
}
