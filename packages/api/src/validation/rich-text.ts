/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { FieldError, FieldErrorCode } from './types';

/** リッチテキストの本文の文字数（テキストの合計）の上限。 */
export const RICH_TEXT_MAX_TEXT_LENGTH = 20000;

/** リッチテキストの本文の画像の枚数の上限。 */
export const RICH_TEXT_MAX_IMAGES = 20;

/** リッチテキストの見出しの段階（1 から、この段階まで）。 */
export const RICH_TEXT_MAX_HEADING_LEVEL = 3;

/** リッチテキストの入れ子の深さの上限（リストの中のリストなど）。 */
const MAX_DEPTH = 10;

/** 本文の画像の key の形（アップロードで返した一時領域の key と、保存したあとの key）。 */
const IMAGE_KEY = /^(uploads\/admin|contents)\/[0-9a-f-]{36}\.jpg$/u;

/** ブロックの中に置ける要素。 */
const BLOCKS = new Set(['paragraph', 'heading', 'bulletList', 'orderedList', 'image']);

/** 段落・見出しの中に置ける要素。 */
const INLINES = new Set(['text', 'hardBreak']);

/** 文字の飾り（リンクは別に確かめる）。 */
const PLAIN_MARKS = new Set(['bold', 'italic', 'underline']);

type Node = Record<string, unknown>;

type Context = { errors: FieldError[]; textLength: number; images: number };

/**
 * オブジェクト（配列・null 以外）かを返します。
 *
 * @param value - 値
 * @returns オブジェクトなら true
 */
const isNode = (value: unknown): value is Node => !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * 違反を足します。
 *
 * @param ctx - 確かめている状態
 * @param field - 項目の位置
 * @param code - 違反の種類
 * @returns いつも false
 */
function fail(ctx: Context, field: string, code: FieldErrorCode): false {
  ctx.errors.push({ field, code });
  return false;
}

/**
 * 要素が、決めた項目だけを持つかを返します。
 *
 * @param node - 要素
 * @param allowed - 持ってよい項目
 * @returns 決めた項目だけなら true
 */
const hasOnly = (node: Node, allowed: readonly string[]): boolean =>
  Object.keys(node).every((key) => allowed.includes(key));

/**
 * 属性が、決めた値（null は省略とみなす）だけを持つかを返します。
 *
 * @param attrs - 属性
 * @param rules - 属性の名前と、値を確かめる関数
 * @returns 決めた値だけなら true
 */
function attrsMatch(attrs: unknown, rules: Readonly<Record<string, (value: unknown) => boolean>>): boolean {
  if (attrs === undefined) return Object.values(rules).every((rule) => rule(undefined));
  if (!isNode(attrs)) return false;
  if (!hasOnly(attrs, Object.keys(rules))) return false;
  return Object.entries(rules).every(([name, rule]) => rule(attrs[name]));
}

/**
 * https の URL かを返します。
 *
 * @param value - 値
 * @returns https の URL なら true
 */
function isHttpsUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * 省略・null・文字列かを返します。
 *
 * @param value - 値
 * @returns 省略・null・文字列なら true
 */
const optionalString = (value: unknown) => value === undefined || value === null || typeof value === 'string';

/**
 * 省略・null かを返します。
 *
 * @param value - 値
 * @returns 省略・null なら true
 */
const absent = (value: unknown) => value === undefined || value === null;

/**
 * 文字の飾りを確かめます。
 *
 * @param marks - 飾りの並び
 * @param path - 項目の位置
 * @param ctx - 確かめている状態
 * @returns 正しければ true
 */
function checkMarks(marks: unknown, path: string, ctx: Context): boolean {
  if (marks === undefined) return true;
  if (!Array.isArray(marks)) return fail(ctx, path, 'invalid_format');
  return marks.every((mark, index) => {
    const at = `${path}[${index}]`;
    if (!isNode(mark) || !hasOnly(mark, ['type', 'attrs'])) return fail(ctx, at, 'invalid_format');
    if (PLAIN_MARKS.has(mark.type as string) && absent(mark.attrs)) return true;
    if (mark.type !== 'link') return fail(ctx, at, 'invalid_value');
    const ok = attrsMatch(mark.attrs, {
      href: isHttpsUrl,
      target: (value) => absent(value) || value === '_blank',
      rel: optionalString,
      class: absent,
    });
    return ok || fail(ctx, `${at}.attrs`, 'invalid_value');
  });
}

/**
 * 段落・見出しの中の要素を確かめます。
 *
 * @param node - 要素
 * @param path - 項目の位置
 * @param ctx - 確かめている状態
 * @returns 正しければ true
 */
function checkInline(node: Node, path: string, ctx: Context): boolean {
  if (!INLINES.has(node.type as string)) return fail(ctx, path, 'invalid_value');
  if (node.type === 'hardBreak') {
    return hasOnly(node, ['type', 'marks'])
      ? checkMarks(node.marks, `${path}.marks`, ctx)
      : fail(ctx, path, 'invalid_format');
  }
  if (!hasOnly(node, ['type', 'text', 'marks'])) return fail(ctx, path, 'invalid_format');
  if (typeof node.text !== 'string' || node.text === '') return fail(ctx, `${path}.text`, 'invalid_format');
  ctx.textLength += [...node.text].length;
  return checkMarks(node.marks, `${path}.marks`, ctx);
}

/**
 * 子の要素の並びを確かめます。
 *
 * @param content - 子の要素の並び
 * @param path - 項目の位置
 * @param ctx - 確かめている状態
 * @param check - 1 つの要素を確かめる関数
 * @param required - 1 つ以上要るか
 * @returns 正しければ true
 */
function checkChildren(
  content: unknown,
  path: string,
  ctx: Context,
  check: (node: Node, at: string) => boolean,
  required: boolean,
): boolean {
  if (content === undefined && !required) return true;
  if (!Array.isArray(content)) return fail(ctx, path, 'invalid_format');
  if (required && content.length === 0) return fail(ctx, path, 'required');
  return content
    .map((child, index) => {
      const at = `${path}[${index}]`;
      return isNode(child) ? check(child, at) : fail(ctx, at, 'invalid_format');
    })
    .every(Boolean);
}

/**
 * リストの項目を確かめます。
 *
 * @param node - 要素
 * @param path - 項目の位置
 * @param ctx - 確かめている状態
 * @param depth - 入れ子の深さ
 * @returns 正しければ true
 */
function checkListItem(node: Node, path: string, ctx: Context, depth: number): boolean {
  if (node.type !== 'listItem') return fail(ctx, path, 'invalid_value');
  if (!hasOnly(node, ['type', 'content'])) return fail(ctx, path, 'invalid_format');
  return checkChildren(
    node.content,
    `${path}.content`,
    ctx,
    (child, at) => checkBlock(child, at, ctx, depth + 1),
    true,
  );
}

/**
 * 段落・見出しを確かめます（見出しは段階も）。
 *
 * @param node - 要素
 * @param path - 項目の位置
 * @param ctx - 確かめている状態
 * @returns 正しければ true
 */
function checkTextBlock(node: Node, path: string, ctx: Context): boolean {
  if (!hasOnly(node, ['type', 'attrs', 'content'])) return fail(ctx, path, 'invalid_format');
  const attrsOk =
    node.type === 'heading'
      ? attrsMatch(node.attrs, {
          level: (value) =>
            Number.isInteger(value) && (value as number) >= 1 && (value as number) <= RICH_TEXT_MAX_HEADING_LEVEL,
        })
      : attrsMatch(node.attrs, {});
  if (!attrsOk) return fail(ctx, `${path}.attrs`, 'invalid_value');
  return checkChildren(node.content, `${path}.content`, ctx, (child, at) => checkInline(child, at, ctx), false);
}

/**
 * 画像を確かめます。
 *
 * @param node - 要素
 * @param path - 項目の位置
 * @param ctx - 確かめている状態
 * @returns 正しければ true
 */
function checkImage(node: Node, path: string, ctx: Context): boolean {
  if (!hasOnly(node, ['type', 'attrs'])) return fail(ctx, path, 'invalid_format');
  ctx.images += 1;
  const ok = attrsMatch(node.attrs, {
    key: (value) => typeof value === 'string' && IMAGE_KEY.test(value),
    alt: optionalString,
    title: optionalString,
    // 返したときに付けた表示用の URL、保存のときは使わない
    src: optionalString,
  });
  return ok || fail(ctx, `${path}.attrs`, 'invalid_value');
}

/**
 * ブロック（段落・見出し・リスト・画像）を確かめます。
 *
 * @param node - 要素
 * @param path - 項目の位置
 * @param ctx - 確かめている状態
 * @param depth - 入れ子の深さ
 * @returns 正しければ true
 */
function checkBlock(node: Node, path: string, ctx: Context, depth: number): boolean {
  if (depth > MAX_DEPTH) return fail(ctx, path, 'out_of_range');
  if (!BLOCKS.has(node.type as string)) return fail(ctx, path, 'invalid_value');
  if (node.type === 'image') return checkImage(node, path, ctx);
  if (node.type === 'paragraph' || node.type === 'heading') return checkTextBlock(node, path, ctx);
  if (!hasOnly(node, ['type', 'attrs', 'content'])) return fail(ctx, path, 'invalid_format');
  const attrsOk =
    node.type === 'orderedList'
      ? attrsMatch(node.attrs, {
          start: (value) => absent(value) || (Number.isInteger(value) && (value as number) >= 1),
          type: absent,
        })
      : attrsMatch(node.attrs, {});
  if (!attrsOk) return fail(ctx, `${path}.attrs`, 'invalid_value');
  return checkChildren(node.content, `${path}.content`, ctx, (child, at) => checkListItem(child, at, ctx, depth), true);
}

/**
 * リッチテキストの本文（Tiptap の JSON の文書）が、使える要素だけでできているかを確かめます。
 * 使えるのは、見出し・段落（改行を含む）・太字・斜体・下線・箇条書き・番号付きのリスト・リンク（https だけ）・画像です。
 * 文字数・画像の枚数の上限も確かめます。
 *
 * @param body - 本文
 * @param field - 本文の項目の名前（違反の位置の先頭）
 * @returns 違反の一覧（正しければ空）
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function validateRichText(body: unknown, field: string): FieldError[] {
  const ctx: Context = { errors: [], textLength: 0, images: 0 };
  if (!isNode(body) || body.type !== 'doc' || !hasOnly(body, ['type', 'content'])) {
    return [{ field, code: 'invalid_format' }];
  }
  checkChildren(body.content, `${field}.content`, ctx, (child, at) => checkBlock(child, at, ctx, 1), false);
  if (ctx.errors.length > 0) return ctx.errors;
  if (ctx.textLength === 0 && ctx.images === 0) return [{ field, code: 'required' }];
  if (ctx.textLength > RICH_TEXT_MAX_TEXT_LENGTH) return [{ field, code: 'too_long' }];
  if (ctx.images > RICH_TEXT_MAX_IMAGES) return [{ field, code: 'out_of_range' }];
  return [];
}
