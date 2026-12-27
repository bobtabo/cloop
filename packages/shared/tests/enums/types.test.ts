/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expectTypeOf, it } from 'vitest';

import { type Category, Region } from '../../src/enums';

describe('区分値の型', () => {
  it('コードの型はコードの文字列の合併になる', () => {
    expectTypeOf<Category>().toEqualTypeOf<'tops' | 'bottoms' | 'outer' | 'shoes' | 'accessories'>();
  });

  it('is で絞り込める', () => {
    const value: unknown = 'tokyo';
    if (Region.is(value)) {
      expectTypeOf(value).toEqualTypeOf<Region>();
    }
  });

  it('付帯情報の型を保つ', () => {
    expectTypeOf(Region.get('tokyo').latitude).toExtend<number>();
  });
});
