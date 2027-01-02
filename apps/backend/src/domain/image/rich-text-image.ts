/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

type RichText = components['schemas']['RichText'];

/** 本文の画像の属性（保存のときは key、返すときは表示用の src を持つ）。 */
export type RichTextImageAttrs = { key?: string; src?: string; alt?: string | null; title?: string | null };

type Node = { type?: unknown; attrs?: unknown; content?: unknown };

/**
 * 要素の並びの画像の属性を、順に置き換えます（ほかの要素は、子の要素をたどるだけで変えない）。
 *
 * @param nodes - 要素の並び
 * @param replace - 画像の属性を置き換える関数
 * @returns 置き換えた要素の並び
 */
async function mapNodes(
  nodes: readonly unknown[],
  replace: (attrs: RichTextImageAttrs) => Promise<RichTextImageAttrs>,
): Promise<unknown[]> {
  const mapped: unknown[] = [];
  // 画像の保存・公開は S3 を使うため、1 枚ずつ順に行う
  for (const node of nodes) {
    if (!node || typeof node !== 'object') {
      mapped.push(node);
      continue;
    }
    const { type, attrs, content } = node as Node;
    if (type === 'image') {
      mapped.push({ ...node, attrs: await replace((attrs ?? {}) as RichTextImageAttrs) });
    } else if (Array.isArray(content)) {
      mapped.push({ ...node, content: await mapNodes(content, replace) });
    } else {
      mapped.push(node);
    }
  }
  return mapped;
}

/**
 * 本文の画像の属性を、順に置き換えた新しい本文を返します（本文は変えません）。
 *
 * @param body - 本文
 * @param replace - 画像の属性を置き換える関数
 * @returns 置き換えた本文
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export async function mapRichTextImages(
  body: RichText,
  replace: (attrs: RichTextImageAttrs) => Promise<RichTextImageAttrs>,
): Promise<RichText> {
  return { ...body, content: (await mapNodes(body.content, replace)) as RichText['content'] };
}

/**
 * 本文の画像のキーを返します（重ならない）。
 *
 * @param body - 本文
 * @returns 画像のキー
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function richTextImageKeys(body: RichText): string[] {
  const keys = new Set<string>();
  const walk = (nodes: readonly unknown[]) => {
    for (const node of nodes) {
      if (!node || typeof node !== 'object') continue;
      const { type, attrs, content } = node as Node;
      const key = (attrs as RichTextImageAttrs | undefined)?.key;
      if (type === 'image' && typeof key === 'string') keys.add(key);
      if (Array.isArray(content)) walk(content);
    }
  };
  walk(body.content);
  return [...keys];
}
