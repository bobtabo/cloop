/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { validateRequest, validateSchema } from '../../src/validation';

const item = (overrides: Record<string, unknown> = {}) => ({
  name: 'ブルーのニット',
  category: 'tops',
  image_keys: ['users/1/tmp/a.jpg'],
  ...overrides,
});

describe('validateSchema', () => {
  it('正しい値は、整えた値を返す（前後の空白を除き、空の任意項目は null、未定義の項目は除く）', () => {
    const result = validateSchema('ItemCreate', item({ name: '　ブルーのニット ', material: '  ', unknown: 1 }));
    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({ name: 'ブルーのニット', category: 'tops', material: null }),
    });
    expect(result.ok && 'unknown' in (result.value as object)).toBe(false);
  });

  it('違反は最初で止めず、項目の位置と違反の種類をまとめて返す', () => {
    const result = validateSchema('ItemCreate', { name: '', category: 'TOPS', color: 'gold', image_keys: [] });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors).toEqual(
      expect.arrayContaining([
        { field: 'name', code: 'required' },
        { field: 'category', code: 'invalid_value' },
        { field: 'color', code: 'invalid_value' },
        { field: 'image_keys', code: 'required' },
      ]),
    );
  });

  it('文字数はコードポイントで数える（絵文字も 1 文字）', () => {
    expect(validateSchema('ItemCreate', item({ name: '😀'.repeat(100) })).ok).toBe(true);
    expect(validateSchema('ItemCreate', item({ name: '😀'.repeat(101) }))).toEqual({
      ok: false,
      errors: [{ field: 'name', code: 'too_long' }],
    });
  });

  it('改行はメモだけに許し、ほかの制御文字は受け付けない', () => {
    expect(validateSchema('WearEvaluation', { memo: '1 行目\n2 行目' }).ok).toBe(true);
    expect(validateSchema('ItemCreate', item({ name: '1 行目\n2 行目' }))).toEqual({
      ok: false,
      errors: [{ field: 'name', code: 'invalid_format' }],
    });
    expect(validateSchema('WearEvaluation', { memo: 'タブ\tあり' })).toEqual({
      ok: false,
      errors: [{ field: 'memo', code: 'invalid_format' }],
    });
  });

  it('数値の範囲・整数', () => {
    expect(validateSchema('WearEvaluation', { satisfaction: 6 })).toEqual({
      ok: false,
      errors: [{ field: 'satisfaction', code: 'out_of_range' }],
    });
    expect(validateSchema('WearEvaluation', { satisfaction: 2.5 })).toEqual({
      ok: false,
      errors: [{ field: 'satisfaction', code: 'invalid_format' }],
    });
    expect(validateSchema('WearEvaluation', { satisfaction: '3' })).toEqual({
      ok: false,
      errors: [{ field: 'satisfaction', code: 'invalid_format' }],
    });
  });

  it('日付は実在する日付に限る', () => {
    const record = { worn_on: '2026-02-30', region: 'tokyo', item_ids: [1] };
    expect(validateSchema('WearRecordCreate', record)).toEqual({
      ok: false,
      errors: [{ field: 'worn_on', code: 'invalid_format' }],
    });
  });

  it('配列の件数・重複・要素の違反は、添字つきの位置で返す', () => {
    expect(validateSchema('WearRecordCreate', { worn_on: '2026-12-24', region: 'tokyo', item_ids: [1, 1] })).toEqual({
      ok: false,
      errors: [{ field: 'item_ids', code: 'duplicated' }],
    });
    const many = Array.from({ length: 31 }, (_, index) => index + 1);
    expect(validateSchema('WearRecordCreate', { worn_on: '2026-12-24', region: 'tokyo', item_ids: many })).toEqual({
      ok: false,
      errors: [{ field: 'item_ids', code: 'too_long' }],
    });
    expect(validateSchema('WearRecordCreate', { worn_on: '2026-12-24', region: 'tokyo', item_ids: [1, 'x'] })).toEqual({
      ok: false,
      errors: [{ field: 'item_ids[1]', code: 'invalid_format' }],
    });
  });

  it('必須で null を許す項目は、null を受け付けるが省略は違反にする', () => {
    const settings = { region: 'tokyo', temperature_tendency: 'normal', version: 1 };
    expect(validateSchema('SettingsUpdate', { ...settings, lifestyle: null }).ok).toBe(true);
    expect(validateSchema('SettingsUpdate', settings)).toEqual({
      ok: false,
      errors: [{ field: 'lifestyle', code: 'required' }],
    });
  });

  it('oneOf の形は、定義した項目だけを受け付ける（アイテム編集の画像）', () => {
    const update = (images: unknown[]) => item({ image_keys: undefined, images, version: 1 });
    expect(validateSchema('ItemUpdate', update([{ image_id: 1 }, { image_key: 'users/1/tmp/b.jpg' }])).ok).toBe(true);
    for (const key of ['constructor', 'toString', '__proto__']) {
      const image = JSON.parse(`{"image_id": 1, "${key}": 123}`) as unknown;
      expect(validateSchema('ItemUpdate', update([image]))).toEqual({
        ok: false,
        errors: [{ field: 'images[0]', code: 'invalid_value' }],
      });
    }
    expect(validateSchema('ItemUpdate', update([{ image_id: 1, image_key: 'x' }]))).toEqual({
      ok: false,
      errors: [{ field: 'images[0]', code: 'invalid_value' }],
    });
  });

  it('判別の項目（discriminator）で形を選ぶ（再提案）', () => {
    expect(validateSchema('SuggestionRegeneration', { pattern: 'all' }).ok).toBe(true);
    expect(validateSchema('SuggestionRegeneration', { pattern: 'unknown' })).toEqual({
      ok: false,
      errors: [{ field: 'pattern', code: 'invalid_value' }],
    });
    for (const pattern of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
      expect(validateSchema('SuggestionRegeneration', { pattern })).toEqual({
        ok: false,
        errors: [{ field: 'pattern', code: 'invalid_value' }],
      });
    }
    expect(validateSchema('SuggestionRegeneration', {})).toEqual({
      ok: false,
      errors: [{ field: 'pattern', code: 'required' }],
    });
  });

  it('値そのものが無いときは、null を許すスキーマでなければ違反にする', () => {
    expect(validateSchema('ItemCreate', null)).toEqual({ ok: false, errors: [{ field: '', code: 'required' }] });
    expect(validateSchema('ItemCreate', undefined)).toEqual({ ok: false, errors: [{ field: '', code: 'required' }] });
    expect(validateSchema('SuggestionRegeneration', null)).toEqual({
      ok: false,
      errors: [{ field: '', code: 'required' }],
    });
  });

  it('オブジェクトでない値は形式の違反', () => {
    expect(validateSchema('ItemCreate', 'text')).toEqual({
      ok: false,
      errors: [{ field: '', code: 'invalid_format' }],
    });
  });
});

describe('validateRequest', () => {
  it('クエリの文字列を型に直して確かめる', () => {
    const result = validateRequest('listItems', { query: { limit: '20', is_favorite: 'true', categories: 'tops' } });
    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({
        query: expect.objectContaining({ limit: 20, is_favorite: true, categories: ['tops'] }),
      }),
    });
  });

  it('パラメーターの違反は、パラメーターの名前で返す', () => {
    expect(validateRequest('listItems', { query: { limit: '101', categories: ['tops', 'hats'] } })).toEqual({
      ok: false,
      errors: expect.arrayContaining([
        { field: 'limit', code: 'out_of_range' },
        { field: 'categories[1]', code: 'invalid_value' },
      ]),
    });
    expect(validateRequest('listWearRecordCalendar', { query: { month: '2026/12' } })).toEqual({
      ok: false,
      errors: [{ field: 'month', code: 'invalid_format' }],
    });
  });

  it('必須のヘッダー（冪等キー）は、名前の大文字・小文字を区別せずに確かめる', () => {
    const body = { items: [item()] };
    expect(validateRequest('createItems', { header: { 'idempotency-key': 'key-1' }, body }).ok).toBe(true);
    expect(validateRequest('createItems', { body })).toEqual({
      ok: false,
      errors: [{ field: 'Idempotency-Key', code: 'required' }],
    });
  });

  it('必須の本文がないときは違反にする', () => {
    expect(validateRequest('createSuggestion', {})).toEqual({ ok: false, errors: [{ field: '', code: 'required' }] });
  });

  it('本文の配列の中の違反は、添字つきの位置で返す', () => {
    const body = { items: [item(), item({ name: 'x'.repeat(101), category: undefined })] };
    expect(validateRequest('createItems', { header: { 'Idempotency-Key': 'k' }, body })).toEqual({
      ok: false,
      errors: expect.arrayContaining([
        { field: 'items[1].name', code: 'too_long' },
        { field: 'items[1].category', code: 'required' },
      ]),
    });
  });

  it('形を決めない項目（リッチテキストの文書）は、中身を除かずにそのまま残す', () => {
    const body = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '日時' }] },
        { type: 'paragraph', content: [{ type: 'text', text: '2:00〜4:00', marks: [{ type: 'bold' }] }] },
      ],
    };
    const result = validateRequest('storeAnnouncement', {
      body: { title: 'メンテナンスのお知らせ', body, publish: false },
    });
    expect(result).toEqual({ ok: true, value: expect.objectContaining({ body: expect.objectContaining({ body }) }) });
  });
});
