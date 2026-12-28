/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { requestBodyPropertyLimit, schemaPropertyLimit } from '../../src/validation';

describe('schemaPropertyLimit', () => {
  it('配列の要素の数の上限を返す', () => {
    expect(schemaPropertyLimit('SuggestionCondition', 'wanted_item_ids')).toBe(10);
  });

  it('文字列の長さの上限を返す', () => {
    expect(schemaPropertyLimit('WearEvaluation', 'memo')).toBe(1000);
  });

  it('allOf・$ref をたどって探す', () => {
    expect(schemaPropertyLimit('WearRecordCreate', 'item_ids')).toBe(30);
    expect(schemaPropertyLimit('ItemCreate', 'image_keys')).toBe(10);
  });

  it('項目が無い・上限が無いときは、エラーにする', () => {
    expect(() => schemaPropertyLimit('SuggestionCondition', 'unknown')).toThrow('SuggestionCondition.unknown');
    expect(() => schemaPropertyLimit('SuggestionCondition', 'target_date')).toThrow();
  });
});

describe('requestBodyPropertyLimit', () => {
  it('リクエストの本文の項目の上限を返す', () => {
    expect(requestBodyPropertyLimit('createItems', 'items')).toBe(10);
    expect(requestBodyPropertyLimit('createItemAnalysis', 'image_keys')).toBe(10);
  });

  it('本文が無い操作は、エラーにする', () => {
    expect(() => requestBodyPropertyLimit('logout', 'items')).toThrow('logout.items');
  });
});
