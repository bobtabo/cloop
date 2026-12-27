/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { assign, attributes } from '../../../src/support/mappers/assign';
import { camelCase, snakeCase, toSnakeCase } from '../../../src/support/mappers/case';

class Target {
  id: number | null = null;
  purchaseDate: string | null = null;
  name = '';
  describe(): string {
    return this.name;
  }
}

describe('assign', () => {
  it('同じ名前・キャメルケースにした名前のプロパティに写し、持たない項目・undefined は無視する', () => {
    const target = assign(new Target(), { id: 1, purchase_date: '2026-12-01', other: 'x', name: undefined });
    expect(target).toEqual(Object.assign(new Target(), { id: 1, purchaseDate: '2026-12-01' }));
    expect(Object.hasOwn(target, 'other')).toBe(false);
  });

  it('読み替え・除外ができ、メソッドには写さない', () => {
    const target = assign(
      new Target(),
      { itemName: 'シャツ', id: 2, describe: 'x' },
      {
        convert: { itemName: 'name' },
        excludes: ['id'],
      },
    );
    expect(target.name).toBe('シャツ');
    expect(target.id).toBeNull();
    expect(target.describe()).toBe('シャツ');
  });

  it('プロパティを項目名と値の組にする', () => {
    expect(attributes(assign(new Target(), { id: 3 }), ['name'])).toEqual({ id: 3, purchaseDate: null });
  });
});

describe('case', () => {
  it('スネークケース・キャメルケースを変換する', () => {
    expect(camelCase('purchase_date')).toBe('purchaseDate');
    expect(snakeCase('purchaseDate')).toBe('purchase_date');
  });

  it('項目名を変えない値を指定できる', () => {
    expect(toSnakeCase({ formFields: { 'X-Amz-Date': 'd' } }, { keep: ['formFields'] })).toEqual({
      form_fields: { 'X-Amz-Date': 'd' },
    });
  });

  it('応答の形にする（入れ子・配列・日時。undefined は含めない）', () => {
    const at = new Date('2026-12-26T00:00:00.000Z');
    expect(toSnakeCase({ itemId: 1, createdAt: at, images: [{ imageUrl: 'u' }], memo: undefined, x: null })).toEqual({
      item_id: 1,
      created_at: '2026-12-26T00:00:00.000Z',
      images: [{ image_url: 'u' }],
      x: null,
    });
  });
});
