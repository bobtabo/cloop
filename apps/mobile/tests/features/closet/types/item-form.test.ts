/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { addDays, today } from '@cloop/shared';

import {
  type ItemAttributes,
  toItemAttributes,
  toItemForm,
  validateItemAttributes,
} from '../../../../src/features/closet/types';

const ATTRIBUTES: ItemAttributes = {
  name: 'ブルーのニット',
  category: 'tops',
  color: 'blue',
  pattern: null,
  material: 'ウール',
  thickness: 'thick',
  size: null,
  brand: null,
  purchase_price: 12800,
  purchase_date: '2026-03-01',
  purchase_shop: null,
  memo: '手洗い\n平干し',
};

describe('アイテムの編集の入力欄', () => {
  it('属性から入力欄の値を作り、そのまま戻すと同じ属性になる', () => {
    const form = toItemForm(ATTRIBUTES);
    expect(form.purchase_date).toBe('2026/03/01');
    expect(form.purchase_price).toBe('12800');
    expect(form.brand).toBe('');
    expect(toItemAttributes(form)).toEqual(ATTRIBUTES);
  });

  it('空の項目は未設定にし、前後の空白を除く', () => {
    const form = { ...toItemForm(ATTRIBUTES), brand: '  ', size: ' M ', purchase_price: '', purchase_date: ' ' };
    expect(toItemAttributes(form)).toMatchObject({ brand: null, size: 'M', purchase_price: null, purchase_date: null });
  });

  it('購入日は「年/月/日」を受け付け、日付でなければエラーにする', () => {
    const base = toItemForm(ATTRIBUTES);
    expect(toItemAttributes({ ...base, purchase_date: '2026/1/5' }).purchase_date).toBe('2026-01-05');
    const invalid = toItemAttributes({ ...base, purchase_date: '2026/02/30' });
    expect(validateItemAttributes(invalid).map((error) => error.field)).toEqual(['purchase_date']);
  });

  it('今日より後の購入日はエラーにし、今日はエラーにしない', () => {
    const future = { ...ATTRIBUTES, purchase_date: addDays(today(), 1) };
    expect(validateItemAttributes(future)).toEqual([{ field: 'purchase_date', code: 'out_of_range' }]);
    expect(validateItemAttributes({ ...ATTRIBUTES, purchase_date: today() })).toEqual([]);
  });

  it('アイテム名が空ならエラーにする', () => {
    const attributes = toItemAttributes({ ...toItemForm(ATTRIBUTES), name: '  ' });
    expect(validateItemAttributes(attributes).map((error) => error.field)).toContain('name');
  });
});
