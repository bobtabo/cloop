/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { RICH_TEXT_MAX_IMAGES, RICH_TEXT_MAX_TEXT_LENGTH, validateRichText } from '../../src/validation';

const doc = (...content: unknown[]) => ({ type: 'doc', content });
const paragraph = (...content: unknown[]) => ({ type: 'paragraph', content });
const text = (value: string, marks?: unknown[]) =>
  marks ? { type: 'text', text: value, marks } : { type: 'text', text: value };
const image = (key = 'contents/0b8a3c2e-5f4d-4e1a-9c7b-2d6e8f0a1b3c.jpg') => ({
  type: 'image',
  attrs: { key, alt: null, title: null },
});

describe('validateRichText', () => {
  it('使える要素だけなら違反なし', () => {
    const body = doc(
      { type: 'heading', attrs: { level: 2 }, content: [text('お知らせ')] },
      paragraph(
        text('太字', [{ type: 'bold' }]),
        { type: 'hardBreak' },
        text('斜体', [{ type: 'italic' }, { type: 'underline' }]),
      ),
      paragraph(
        text('リンク', [
          {
            type: 'link',
            attrs: { href: 'https://example.com', target: '_blank', rel: 'noopener noreferrer nofollow', class: null },
          },
        ]),
      ),
      { type: 'bulletList', content: [{ type: 'listItem', content: [paragraph(text('項目'))] }] },
      {
        type: 'orderedList',
        attrs: { start: 1, type: null },
        content: [
          {
            type: 'listItem',
            content: [
              paragraph(text('親')),
              { type: 'bulletList', content: [{ type: 'listItem', content: [paragraph(text('子'))] }] },
            ],
          },
        ],
      },
      image(),
      paragraph(),
    );
    expect(validateRichText(body, 'body')).toEqual([]);
  });

  it('文書でなければ invalid_format', () => {
    expect(validateRichText({ type: 'paragraph', content: [] }, 'body')).toEqual([
      { field: 'body', code: 'invalid_format' },
    ]);
    expect(validateRichText('<p>x</p>', 'body')).toEqual([{ field: 'body', code: 'invalid_format' }]);
  });

  it('使えない要素は、その位置で invalid_value', () => {
    const body = doc(paragraph(text('a')), { type: 'codeBlock', content: [text('x')] });
    expect(validateRichText(body, 'body')).toEqual([{ field: 'body.content[1]', code: 'invalid_value' }]);
  });

  it('使えない飾りは invalid_value', () => {
    const body = doc(paragraph(text('a', [{ type: 'code' }])));
    expect(validateRichText(body, 'body')).toEqual([
      { field: 'body.content[0].content[0].marks[0]', code: 'invalid_value' },
    ]);
  });

  it('https でないリンクは invalid_value', () => {
    for (const href of ['http://example.com', 'javascript:alert(1)', 'not a url']) {
      const body = doc(paragraph(text('a', [{ type: 'link', attrs: { href } }])));
      expect(validateRichText(body, 'body')).toEqual([
        { field: 'body.content[0].content[0].marks[0].attrs', code: 'invalid_value' },
      ]);
    }
  });

  it('決めていない属性・項目は違反にする', () => {
    expect(validateRichText(doc({ type: 'paragraph', attrs: { style: 'color:red' }, content: [] }), 'body')).toEqual([
      { field: 'body.content[0].attrs', code: 'invalid_value' },
    ]);
    expect(validateRichText(doc(paragraph({ type: 'text', text: 'a', html: '<b>' })), 'body')).toEqual([
      { field: 'body.content[0].content[0]', code: 'invalid_format' },
    ]);
  });

  it('見出しの段階は 1 から上限まで', () => {
    const body = doc({ type: 'heading', attrs: { level: 4 }, content: [text('a')] });
    expect(validateRichText(body, 'body')).toEqual([{ field: 'body.content[0].attrs', code: 'invalid_value' }]);
  });

  it('画像の key はアップロードで返す形だけ', () => {
    const body = doc(image('items/1/a.png'));
    expect(validateRichText(body, 'body')).toEqual([{ field: 'body.content[0].attrs', code: 'invalid_value' }]);
    expect(validateRichText(doc({ type: 'image', attrs: { src: 'https://example.com/a.png' } }), 'body')).toEqual([
      { field: 'body.content[0].attrs', code: 'invalid_value' },
    ]);
  });

  it('画像は、一時領域・保存領域の JPEG の key を受け付け、表示用の src は持ってよい', () => {
    const uploaded = { type: 'image', attrs: { key: 'uploads/admin/0b8a3c2e-5f4d-4e1a-9c7b-2d6e8f0a1b3c.jpg' } };
    const saved = {
      type: 'image',
      attrs: { key: 'contents/0b8a3c2e-5f4d-4e1a-9c7b-2d6e8f0a1b3c.jpg', src: 'https://cdn.example/a.jpg' },
    };
    expect(validateRichText(doc(uploaded, saved), 'body')).toEqual([]);
    expect(validateRichText(doc(image('contents/0b8a3c2e-5f4d-4e1a-9c7b-2d6e8f0a1b3c.png')), 'body')).toEqual([
      { field: 'body.content[0].attrs', code: 'invalid_value' },
    ]);
  });

  it('空の本文は required', () => {
    expect(validateRichText(doc(paragraph()), 'body')).toEqual([{ field: 'body', code: 'required' }]);
  });

  it('文字数・画像の枚数の上限', () => {
    expect(validateRichText(doc(paragraph(text('あ'.repeat(RICH_TEXT_MAX_TEXT_LENGTH + 1)))), 'body')).toEqual([
      { field: 'body', code: 'too_long' },
    ]);
    const images = Array.from({ length: RICH_TEXT_MAX_IMAGES + 1 }, () => image());
    expect(validateRichText(doc(...images), 'body')).toEqual([{ field: 'body', code: 'out_of_range' }]);
  });

  it('空のリストは required', () => {
    expect(validateRichText(doc({ type: 'bulletList', content: [] }), 'body')).toEqual([
      { field: 'body.content[0].content', code: 'required' },
    ]);
  });
});
