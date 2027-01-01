/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { isDateString } from '@cloop/shared';

import type { FieldError, FieldErrorCode, SchemaRule } from './types';

/**
 * 検証の結果。
 * 成功したときは、整えた値（前後の空白を除く・空の任意項目を null にする・未定義の項目を除く）を返す。
 */
export type ValidationResult<T = unknown> = { ok: true; value: T } | { ok: false; errors: FieldError[] };

type Context = {
  schemas: Readonly<Record<string, SchemaRule>>;
  errors: FieldError[];
};

/**
 * 項目の位置をつなぎます（`items[0].name` の形）。
 *
 * @param path - 親の位置
 * @param key - 項目の名前か、配列の位置
 * @returns つないだ位置
 */
const joinPath = (path: string, key: string | number): string =>
  typeof key === 'number' ? `${path}[${key}]` : path === '' ? key : `${path}.${key}`;

/** 改行を許す項目（#33：改行はメモだけに許す）。 */
const MULTILINE_FIELDS = new Set(['memo']);
// 改行（\n・\r）以外の制御文字、改行は LINE_BREAKS で別に扱う
// eslint-disable-next-line no-control-regex -- 制御文字を見つけるための正規表現
const CONTROL_CHARS = /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/;
const LINE_BREAKS = /[\r\n]/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

/**
 * 値が配列でないオブジェクトかを判定します。
 *
 * @param value - 値
 * @returns オブジェクトなら true
 */
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * Unicode の文字（コードポイント）単位の長さを返します（MySQL の utf8mb4 の数え方と揃えます、#33）。
 *
 * @param value - 文字列
 * @returns 文字数
 */
const lengthOf = (value: string): number => [...value].length;

/**
 * $ref のルールを、参照先のルールにします。
 *
 * @param rule - ルール
 * @param ctx - 検証の文脈（スキーマの一覧・違反）
 * @returns 参照先のルール
 */
function resolve(rule: SchemaRule, ctx: Context): SchemaRule {
  let current = rule;
  const seen = new Set<string>();
  while (current.$ref) {
    if (seen.has(current.$ref)) {
      throw new Error(`$ref が循環しています: ${current.$ref}`);
    }
    seen.add(current.$ref);
    const target = ctx.schemas[current.$ref];
    if (!target) {
      throw new Error(`スキーマがありません: ${current.$ref}`);
    }
    current = target;
  }
  return current;
}

/**
 * allOf を、ひとつのオブジェクトのルールにまとめます。
 *
 * @param rule - ルール
 * @param ctx - 検証の文脈（スキーマの一覧・違反）
 * @returns まとめたルール
 */
function flatten(rule: SchemaRule, ctx: Context): SchemaRule {
  const resolved = resolve(rule, ctx);
  if (!resolved.allOf) {
    return resolved;
  }
  const { allOf, ...rest } = resolved;
  const parts = [rest, ...allOf.map((part) => flatten(part, ctx))];
  const merged: SchemaRule = {};
  for (const part of parts) {
    Object.assign(merged, { ...part, properties: undefined, required: undefined });
  }
  const properties: Record<string, SchemaRule> = Object.assign({}, ...parts.map((part) => part.properties ?? {}));
  merged.properties = properties;
  merged.required = [...new Set(parts.flatMap((part) => part.required ?? []))];
  if (!merged.type && Object.keys(properties).length > 0) {
    merged.type = 'object';
  }
  return merged;
}

/**
 * 違反を足します。
 *
 * @param ctx - 検証の文脈（スキーマの一覧・違反）
 * @param field - 項目の位置
 * @param code - 違反の種類
 * @returns 常に undefined
 */
function fail(ctx: Context, field: string, code: FieldErrorCode): undefined {
  ctx.errors.push({ field, code });
  return undefined;
}

/**
 * 値をルールで確かめ、整えた値を返します。
 * 違反は ctx.errors に足します。
 *
 * @param rule - ルール
 * @param value - 値
 * @param path - 項目の位置
 * @param ctx - 検証の文脈（スキーマの一覧・違反）
 * @param key - 項目の名前
 * @returns 整えた値
 */
function check(rule: SchemaRule, value: unknown, path: string, ctx: Context, key?: string): unknown {
  const schema = flatten(rule, ctx);
  if (schema.oneOf) {
    return checkOneOf(schema, value, path, ctx, key);
  }
  if (value === null || value === undefined) {
    return null;
  }
  if (schema.enum && schema.type !== 'string') {
    return schema.enum.includes(value as never) ? value : fail(ctx, path, 'invalid_value');
  }
  switch (schema.type) {
    case 'string':
      return checkString(schema, value, path, ctx, key);
    case 'integer':
    case 'number':
      return checkNumber(schema, value, path, ctx);
    case 'boolean':
      return typeof value === 'boolean' ? value : fail(ctx, path, 'invalid_format');
    case 'array':
      return checkArray(schema, value, path, ctx);
    case 'object':
      return checkObject(schema, value, path, ctx);
    default:
      return schema.properties ? checkObject(schema, value, path, ctx) : value;
  }
}

/**
 * 文字列のルール（長さ・形式・列挙・パターン）で確かめます。
 *
 * @param schema - ルール
 * @param value - 値
 * @param path - 項目の位置
 * @param ctx - 検証の文脈（スキーマの一覧・違反）
 * @param key - 項目の名前
 * @returns 整えた値
 */
function checkString(schema: SchemaRule, value: unknown, path: string, ctx: Context, key?: string): unknown {
  if (typeof value !== 'string') {
    return fail(ctx, path, 'invalid_format');
  }
  // 前後の空白（全角の空白・改行を含む）を除く、呼び出し側が空かどうかを判断する
  const text = value.trim();
  if (text === '') {
    return null;
  }
  if (CONTROL_CHARS.test(text) || (LINE_BREAKS.test(text) && !MULTILINE_FIELDS.has(key ?? ''))) {
    return fail(ctx, path, 'invalid_format');
  }
  if (schema.enum) {
    return schema.enum.includes(text) ? text : fail(ctx, path, 'invalid_value');
  }
  const length = lengthOf(text);
  if (schema.maxLength !== undefined && length > schema.maxLength) {
    return fail(ctx, path, 'too_long');
  }
  if (schema.minLength !== undefined && length < schema.minLength) {
    return fail(ctx, path, 'too_short');
  }
  if (schema.format === 'date' && !isDateString(text)) {
    return fail(ctx, path, 'invalid_format');
  }
  if (schema.format === 'date-time' && (!DATE_TIME.test(text) || Number.isNaN(Date.parse(text)))) {
    return fail(ctx, path, 'invalid_format');
  }
  if (schema.pattern !== undefined && !new RegExp(schema.pattern, 'u').test(text)) {
    return fail(ctx, path, 'invalid_format');
  }
  return text;
}

/**
 * 数値のルール（整数・最小・最大）で確かめます。
 *
 * @param schema - ルール
 * @param value - 値
 * @param path - 項目の位置
 * @param ctx - 検証の文脈（スキーマの一覧・違反）
 * @returns 整えた値
 */
function checkNumber(schema: SchemaRule, value: unknown, path: string, ctx: Context): unknown {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fail(ctx, path, 'invalid_format');
  }
  if (schema.type === 'integer' && !Number.isInteger(value)) {
    return fail(ctx, path, 'invalid_format');
  }
  if (
    (schema.minimum !== undefined && value < schema.minimum) ||
    (schema.maximum !== undefined && value > schema.maximum)
  ) {
    return fail(ctx, path, 'out_of_range');
  }
  return value;
}

/**
 * 配列のルール（件数・重複・要素）で確かめます。
 *
 * @param schema - ルール
 * @param value - 値
 * @param path - 項目の位置
 * @param ctx - 検証の文脈（スキーマの一覧・違反）
 * @returns 整えた値
 */
function checkArray(schema: SchemaRule, value: unknown, path: string, ctx: Context): unknown {
  if (!Array.isArray(value)) {
    return fail(ctx, path, 'invalid_format');
  }
  const before = ctx.errors.length;
  const items = value.map((item, index) => {
    const itemPath = joinPath(path, index);
    const itemBefore = ctx.errors.length;
    const result = schema.items ? check(schema.items, item, itemPath, ctx) : item;
    // 配列の要素の null・空の文字列は違反にする
    if ((result === null || result === undefined) && ctx.errors.length === itemBefore) {
      fail(ctx, itemPath, 'required');
    }
    return result;
  });
  if (schema.minItems !== undefined && items.length < schema.minItems) {
    return fail(ctx, path, items.length === 0 ? 'required' : 'too_short');
  }
  if (schema.maxItems !== undefined && items.length > schema.maxItems) {
    return fail(ctx, path, 'too_long');
  }
  if (schema.uniqueItems && ctx.errors.length === before) {
    const seen = new Set(items.map((item) => JSON.stringify(item)));
    if (seen.size !== items.length) {
      return fail(ctx, path, 'duplicated');
    }
  }
  return items;
}

/**
 * オブジェクトのルール（必須の項目・各項目）で確かめます。
 *
 * @param schema - ルール
 * @param value - 値
 * @param path - 項目の位置
 * @param ctx - 検証の文脈（スキーマの一覧・違反）
 * @returns 整えた値
 */
function checkObject(schema: SchemaRule, value: unknown, path: string, ctx: Context): unknown {
  if (!isPlainObject(value)) {
    return fail(ctx, path, 'invalid_format');
  }
  const properties = schema.properties ?? {};
  const required = new Set(schema.required ?? []);
  const result: Record<string, unknown> = {};

  for (const [key, propertyRule] of Object.entries(properties)) {
    const field = joinPath(path, key);
    const before = ctx.errors.length;
    // 継承したキー（constructor など）を値として読まないよう、自身のキーだけを見る
    const present = Object.hasOwn(value, key);
    const checked = check(propertyRule, present ? value[key] : undefined, field, ctx, key);
    if (ctx.errors.length > before) {
      continue;
    }
    if (checked === null || checked === undefined) {
      // 必須の項目は、省略・null・空の文字列を違反にする、ただし null を許す（nullable）項目は、項目があれば null でよい
      const nullable = flatten(propertyRule, ctx).nullable === true;
      if (required.has(key) && !(nullable && present && value[key] === null)) {
        fail(ctx, field, 'required');
        continue;
      }
      // 任意の項目は、省略と null を同じ扱い（値なし）にする（#33）
      result[key] = null;
      continue;
    }
    result[key] = checked;
  }

  // 未定義の項目は無視して除く、additionalProperties: false のときだけ違反にする（oneOf で形を分ける項目、#33）
  // additionalProperties: true のときは、形を決めない項目（リッチテキストの文書など）として、そのまま残す
  for (const [key, extra] of Object.entries(value)) {
    if (Object.hasOwn(properties, key)) continue;
    if (schema.additionalProperties === false) {
      fail(ctx, joinPath(path, key), 'invalid_value');
    } else if (schema.additionalProperties === true) {
      result[key] = extra;
    } else if (typeof schema.additionalProperties === 'object') {
      result[key] = check(schema.additionalProperties, extra, joinPath(path, key), ctx, key);
    }
  }
  return result;
}

/**
 * oneOf のルールで確かめます（ちょうど 1 つに合うものを受け付けます）。
 *
 * @param schema - ルール
 * @param value - 値
 * @param path - 項目の位置
 * @param ctx - 検証の文脈（スキーマの一覧・違反）
 * @param key - 項目の名前
 * @returns 整えた値
 */
function checkOneOf(schema: SchemaRule, value: unknown, path: string, ctx: Context, key?: string): unknown {
  const branches = schema.oneOf ?? [];
  if (value === null || value === undefined) {
    return null;
  }
  // 判別の項目（discriminator）があれば、その値で形を選ぶ
  if (schema.discriminator) {
    const { propertyName, mapping } = schema.discriminator;
    const field = joinPath(path, propertyName);
    if (!isPlainObject(value)) {
      return fail(ctx, path, 'invalid_format');
    }
    const tag = value[propertyName];
    if (tag === undefined || tag === null || tag === '') {
      return fail(ctx, field, 'required');
    }
    const branch =
      // 継承したキー（toString・__proto__ など）を参照にしないよう、mapping 自身のキーに限る
      typeof tag === 'string' && mapping && Object.hasOwn(mapping, tag)
        ? { $ref: mapping[tag]! }
        : branches.find((candidate) => flatten(candidate, ctx).properties?.[propertyName]?.enum?.includes(String(tag)));
    if (!branch) {
      return fail(ctx, field, 'invalid_value');
    }
    return check(branch, value, path, ctx, key);
  }
  // 判別の項目がなければ、違反のない形を選ぶ、どれにも合わなければ、項目そのものを違反にする
  for (const branch of branches) {
    const trial: Context = { schemas: ctx.schemas, errors: [] };
    const checked = check(branch, value, path, trial, key);
    if (trial.errors.length === 0) {
      return checked;
    }
  }
  return fail(ctx, path, 'invalid_value');
}

/**
 * 値をルールで確かめます。
 * 値が無い（省略・null・空の文字列）ときは、optional なら null を返し、そうでなければ違反にします。
 * ただし null を許すスキーマ（nullable）は、null を渡せば受け付けます。
 *
 * @param rule - ルール
 * @param value - 値
 * @param schemas - スキーマの一覧
 * @param options - 項目の位置・省略してよいか
 * @returns 整えた値か、違反の一覧
 */
export function validateWith<T = unknown>(
  rule: SchemaRule,
  value: unknown,
  schemas: Readonly<Record<string, SchemaRule>>,
  { path = '', optional = false }: { path?: string; optional?: boolean } = {},
): ValidationResult<T> {
  const ctx: Context = { schemas, errors: [] };
  const checked = check(rule, value, path, ctx);
  if (ctx.errors.length === 0 && (checked === null || checked === undefined) && !optional) {
    const nullable = flatten(rule, ctx).nullable === true;
    if (!(nullable && value === null)) {
      ctx.errors.push({ field: path, code: 'required' });
    }
  }
  return ctx.errors.length > 0 ? { ok: false, errors: ctx.errors } : { ok: true, value: checked as T };
}
