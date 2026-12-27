/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { operations, schemas } from '../generated/rules';
import type { FieldError, OperationRules, ParameterRule, SchemaRule } from './types';
import { type ValidationResult, validateWith } from './validate';

export type { FieldError, FieldErrorCode, OperationRules, ParameterRule, SchemaRule } from './types';
export type { ValidationResult } from './validate';

/** 検証のルールがある操作（OpenAPI の operationId）。 */
export type OperationId = keyof typeof operations;

/** components.schemas のスキーマ名。 */
export type SchemaName = keyof typeof schemas & string;

/**
 * components.schemas のスキーマで値を確かめます（#33）。
 *
 * 例：`validateSchema('ItemCreate', input)`。違反は項目の位置（`images[0].image_key` など）と違反の種類で返します。
 *
 * @param name - スキーマの名前
 * @param value - 確かめる値
 * @returns 整えた値か、違反の一覧
 */
export function validateSchema<T = unknown>(name: SchemaName, value: unknown): ValidationResult<T> {
  return validateWith<T>({ $ref: name }, value, schemas);
}

/**
 * 操作（operationId）の検証のルール（パラメーター・本文の有無など）を返します。
 *
 * @param operationId - OpenAPI の operationId
 * @returns 操作の検証のルール
 */
export function operationRules(operationId: OperationId): OperationRules {
  return operations[operationId];
}

/** リクエストの値（パラメーターは文字列で受け取ってよい。数値・真偽値・配列に直して確かめる）。 */
export type RequestInput = {
  path?: Readonly<Record<string, unknown>>;
  query?: Readonly<Record<string, unknown>>;
  header?: Readonly<Record<string, unknown>>;
  body?: unknown;
};

/** 確かめて整えたリクエストの値。 */
export type ValidatedRequest = {
  path: Record<string, unknown>;
  query: Record<string, unknown>;
  header: Record<string, unknown>;
  body: unknown;
};

/**
 * パラメーターの文字列を、スキーマの型に直します（クエリ・パス・ヘッダーは文字列で届くためです）。
 *
 * @param rule - スキーマのルール
 * @param value - パラメーターの値
 * @returns 直した値
 */
function coerce(rule: SchemaRule, value: unknown): unknown {
  if (rule.type === 'array') {
    const list = Array.isArray(value) ? value : value === undefined ? value : [value];
    return list?.map((item: unknown) => (rule.items ? coerce(rule.items, item) : item));
  }
  if (typeof value !== 'string') {
    return value;
  }
  if (rule.type === 'integer' || rule.type === 'number') {
    const text = value.trim();
    const number = Number(text);
    return text !== '' && Number.isFinite(number) ? number : value;
  }
  if (rule.type === 'boolean') {
    return value === 'true' ? true : value === 'false' ? false : value;
  }
  return value;
}

/**
 * パラメーターの値を、置き場所（パス・クエリ・ヘッダー）から取り出します（ヘッダーは名前の大文字・小文字を区別しません）。
 *
 * @param source - 置き場所の値
 * @param parameter - パラメーターのルール
 * @returns パラメーターの値
 */
function pick(source: Readonly<Record<string, unknown>> | undefined, parameter: ParameterRule): unknown {
  if (!source) return undefined;
  if (parameter.in !== 'header') return source[parameter.name];
  // ヘッダーの名前は大文字・小文字を区別しない
  const name = parameter.name.toLowerCase();
  const entry = Object.entries(source).find(([key]) => key.toLowerCase() === name);
  return entry?.[1];
}

/**
 * 操作（operationId）のパラメーターと本文を、OpenAPI のルールで確かめます（バックエンドの形式の検証。#33）。
 *
 * パラメーターの違反の field はパラメーターの名前、本文の違反の field は本文の項目の位置とします。
 *
 * @param operationId - OpenAPI の operationId
 * @param input - パス・クエリ・ヘッダー・本文
 * @returns 整えた値か、違反の一覧
 */
export function validateRequest(operationId: OperationId, input: RequestInput): ValidationResult<ValidatedRequest> {
  const rules: OperationRules = operations[operationId];
  const errors: FieldError[] = [];
  const result: ValidatedRequest = { path: {}, query: {}, header: {}, body: undefined };

  for (const parameter of rules.parameters as readonly ParameterRule[]) {
    if (parameter.in === 'cookie') continue;
    const raw = coerce(parameter.schema, pick(input[parameter.in], parameter));
    const checked = validateWith(parameter.schema, raw, schemas, { path: parameter.name, optional: true });
    if (!checked.ok) {
      errors.push(...checked.errors);
    } else if (checked.value === null || checked.value === undefined) {
      if (parameter.required) errors.push({ field: parameter.name, code: 'required' });
    } else {
      result[parameter.in][parameter.name] = checked.value;
    }
  }

  const body = rules.body;
  if (body) {
    if (input.body === undefined || input.body === null) {
      if (body.required) errors.push({ field: '', code: 'required' });
    } else {
      const checked = validateWith(body.schema, input.body, schemas);
      if (checked.ok) result.body = checked.value;
      else errors.push(...checked.errors);
    }
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: result };
}
