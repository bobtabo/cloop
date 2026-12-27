/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import {
  Category,
  Color,
  defineEnum,
  ExternalService,
  Feeling,
  Lifestyle,
  Provider,
  Region,
  Scene,
  TemperatureTendency,
  Thickness,
  WeatherCondition,
} from '../../src/enums';

describe('defineEnum', () => {
  const Sample = defineEnum([
    { code: 'first', label: '一番目' },
    { code: 'second_one', label: '二番目' },
  ]);

  it('並び順どおりのコードと区分値を返す', () => {
    expect(Sample.codes).toEqual(['first', 'second_one']);
    expect(Sample.items.map((item) => item.label)).toEqual(['一番目', '二番目']);
  });

  it('コードかどうかを判定する', () => {
    expect(Sample.is('first')).toBe(true);
    expect(Sample.is('third')).toBe(false);
    expect(Sample.is(null)).toBe(false);
    expect(Sample.is(1)).toBe(false);
  });

  it('コードから区分値・表示名を取る（分割代入しても使える）', () => {
    const { get, label } = Sample;
    expect(get('second_one')).toEqual({ code: 'second_one', label: '二番目' });
    expect(label('first')).toBe('一番目');
  });

  it('区分値にないコードはエラーにする', () => {
    expect(() => Sample.get('third' as 'first')).toThrow('区分値にないコードです');
  });

  it('snake_case でないコード・重複したコードはエラーにする', () => {
    expect(() => defineEnum([{ code: 'Camel', label: 'x' }])).toThrow('snake_case');
    expect(() => defineEnum([{ code: 'a-b', label: 'x' }])).toThrow('snake_case');
    expect(() =>
      defineEnum([
        { code: 'dup', label: 'x' },
        { code: 'dup', label: 'y' },
      ]),
    ).toThrow('重複');
  });

  it('定義は変更できない', () => {
    expect(Object.isFrozen(Sample)).toBe(true);
    expect(Object.isFrozen(Sample.codes)).toBe(true);
    expect(Object.isFrozen(Sample.items)).toBe(true);
    expect(Object.isFrozen(Sample.get('first'))).toBe(true);
  });

  it('定義に渡した値を後から書き換えても、定義は変わらない', () => {
    const source = [{ code: 'a', label: 'エー' }];
    const Defined = defineEnum(source);
    source[0]!.label = '書き換え';
    expect(Defined.label('a')).toBe('エー');
  });
});

describe('区分値の定義（#19）', () => {
  it.each([
    ['カテゴリー', Category, ['tops', 'bottoms', 'outer', 'shoes', 'accessories']],
    ['生地の厚さ', Thickness, ['thin', 'regular', 'thick']],
    ['着用シーン', Scene, ['work', 'holiday', 'outing']],
    ['体感評価', Feeling, ['hot', 'slightly_hot', 'comfortable', 'slightly_cold', 'cold']],
    ['天候', WeatherCondition, ['sunny', 'cloudy', 'rainy', 'snowy']],
    ['体感の傾向', TemperatureTendency, ['heat_sensitive', 'normal', 'cold_sensitive']],
    ['ライフスタイル', Lifestyle, ['desk_work', 'active', 'home']],
    ['認証プロバイダー', Provider, ['google', 'line', 'amazon']],
    ['外部サービス', ExternalService, ['rakuten', 'yahoo']],
  ] as const)('%s のコード', (_name, definition, codes) => {
    expect(definition.codes).toEqual(codes);
  });

  it('カラーは 14 の系統で、マルチカラー以外は見本の色を持つ', () => {
    expect(Color.codes).toHaveLength(14);
    for (const item of Color.items) {
      if (item.code === 'multi') {
        expect(item.swatch).toBeNull();
      } else {
        expect(item.swatch).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('活動地域は 47 都道府県で、日本の範囲の緯度・経度を持つ', () => {
    expect(Region.codes).toHaveLength(47);
    expect(Region.codes[0]).toBe('hokkaido');
    expect(Region.codes[12]).toBe('tokyo');
    expect(Region.codes[46]).toBe('okinawa');
    for (const item of Region.items) {
      expect(item.latitude).toBeGreaterThan(24);
      expect(item.latitude).toBeLessThan(46);
      expect(item.longitude).toBeGreaterThan(122);
      expect(item.longitude).toBeLessThan(146);
    }
    expect(Region.label('tokyo')).toBe('東京都');
  });
});
