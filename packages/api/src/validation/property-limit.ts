/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { operations, schemas } from '../generated/rules';
import type { SchemaRule } from './types';
import type { OperationId, SchemaName } from './validate-request';

/**
 * スキーマの中から、項目のルールを探します。
 * `$ref`・`allOf` は、たどって探します。
 *
 * @param schema - スキーマ
 * @param property - 項目の名前
 * @returns 項目のルール（無ければ undefined）
 */
function findProperty(schema: SchemaRule, property: string): SchemaRule | undefined {
  if (schema.$ref !== undefined) {
    const target = schemas[schema.$ref as SchemaName];
    return target && findProperty(target, property);
  }
  const own = schema.properties?.[property];
  if (own) return own;
  for (const part of schema.allOf ?? []) {
    const found = findProperty(part, property);
    if (found) return found;
  }
  return undefined;
}

/**
 * 項目のルールから、上限（配列の要素の数か、文字列の長さ）を返します。
 *
 * @param rule - 項目のルール
 * @param where - エラーの文言に出す、項目の場所
 * @returns 上限
 * @throws Error 項目が無い、または上限が決まっていないとき
 */
function limitOf(rule: SchemaRule | undefined, where: string): number {
  const limit = rule?.maxItems ?? rule?.maxLength;
  if (limit === undefined) throw new Error(`上限の決まりがありません：${where}`);
  return limit;
}

/**
 * components.schemas のスキーマの項目の上限（配列の要素の数か、文字列の長さ）を返します。
 * 画面の入力の上限を、API の決まりと同じにするために使います。
 * 例：`schemaPropertyLimit('WearEvaluation', 'memo')`。
 *
 * @param name - スキーマの名前
 * @param property - 項目の名前
 * @returns 上限
 * @throws Error 項目が無い、または上限が決まっていないとき
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function schemaPropertyLimit(name: SchemaName, property: string): number {
  return limitOf(findProperty({ $ref: name }, property), `${name}.${property}`);
}

/**
 * 操作（operationId）のリクエストの本文の項目の上限（配列の要素の数か、文字列の長さ）を返します。
 * 例：`requestBodyPropertyLimit('createItems', 'items')`。
 *
 * @param operationId - OpenAPI の operationId
 * @param property - 本文の項目の名前
 * @returns 上限
 * @throws Error 本文・項目が無い、または上限が決まっていないとき
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function requestBodyPropertyLimit(operationId: OperationId, property: string): number {
  const body = (operations[operationId] as { body?: { schema: SchemaRule } }).body;
  return limitOf(body && findProperty(body.schema, property), `${operationId}.${property}`);
}
