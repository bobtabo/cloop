/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type CodeOf, defineEnum } from './define';

/** カテゴリー。 */
export const Category = defineEnum([
  { code: 'tops', label: 'トップス' },
  { code: 'bottoms', label: 'ボトムス' },
  { code: 'outer', label: 'アウター' },
  { code: 'shoes', label: 'シューズ' },
  { code: 'accessories', label: '小物' },
]);
export type Category = CodeOf<typeof Category>;

/**
 * カラー（AI の判定と検索で扱える系統の色）。
 * swatch は画面に出す見本の色。
 * マルチカラーは 1 色で表せないため null とし、表し方は画面で決める。
 */
export const Color = defineEnum([
  { code: 'white', label: 'ホワイト', swatch: '#f7f7f5' },
  { code: 'black', label: 'ブラック', swatch: '#1f1f22' },
  { code: 'gray', label: 'グレー', swatch: '#9a9ea4' },
  { code: 'beige', label: 'ベージュ', swatch: '#dcc7a6' },
  { code: 'brown', label: 'ブラウン', swatch: '#7a5536' },
  { code: 'navy', label: 'ネイビー', swatch: '#1d2b4f' },
  { code: 'blue', label: 'ブルー', swatch: '#4a78b8' },
  { code: 'green', label: 'グリーン', swatch: '#4f7a4a' },
  { code: 'yellow', label: 'イエロー', swatch: '#e2c044' },
  { code: 'orange', label: 'オレンジ', swatch: '#e0843a' },
  { code: 'red', label: 'レッド', swatch: '#b8323c' },
  { code: 'pink', label: 'ピンク', swatch: '#e7a5b5' },
  { code: 'purple', label: 'パープル', swatch: '#6f4f93' },
  { code: 'multi', label: 'マルチカラー', swatch: null },
]);
export type Color = CodeOf<typeof Color>;

/** 生地の厚さ。 */
export const Thickness = defineEnum([
  { code: 'thin', label: '薄手' },
  { code: 'regular', label: '普通' },
  { code: 'thick', label: '厚手' },
]);
export type Thickness = CodeOf<typeof Thickness>;

/** 外部サービス（商品情報の取得元）。 */
export const ExternalService = defineEnum([
  { code: 'rakuten', label: '楽天市場' },
  { code: 'yahoo', label: 'Yahoo!ショッピング' },
]);
export type ExternalService = CodeOf<typeof ExternalService>;
