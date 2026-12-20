import type { ImageSourcePropType } from 'react-native';

import type { ItemCategory } from '@/features/closet';

/** 登録に使う画像の取得方法。 */
export type PhotoSource = 'camera' | 'album';

/** アイテムのカラー（登録時に選ぶ候補）。 */
export const itemColors = [
  'ホワイト',
  'アイボリー',
  'ベージュ',
  'ブラウン',
  'グレー',
  'ブラック',
  'ネイビー',
  'ブルー',
  'グリーン',
  'レッド',
  'ピンク',
] as const;
export type ItemColor = (typeof itemColors)[number];

/** カラーの見本の色（服の色を表すデータのため、デザイントークンには含めない）。 */
export const itemColorSwatches: Record<ItemColor, string> = {
  ホワイト: '#f7f7f5',
  アイボリー: '#f3ecdc',
  ベージュ: '#dcc7a6',
  ブラウン: '#7a5536',
  グレー: '#9a9ea4',
  ブラック: '#1f1f22',
  ネイビー: '#1d2b4f',
  ブルー: '#4a78b8',
  グリーン: '#4f7a4a',
  レッド: '#b8323c',
  ピンク: '#e7a5b5',
};

/** AI 解析で検出されたアイテム（解析結果の初期値）。 */
export type DetectedItem = {
  id: string;
  /** 検出結果の種類（「ニット・セーター」等） */
  label: string;
  name: string;
  category: ItemCategory;
  color: ItemColor;
  image: ImageSourcePropType;
};

/** 登録に使う画像と、その解析結果。 */
export type RegistrationPhoto = {
  id: string;
  image: ImageSourcePropType;
  /** 読み上げ用の説明 */
  alt: string;
  detections: DetectedItem[];
};

/** 確認・編集中のアイテムの情報。 */
export type ItemDraft = {
  name: string;
  category: ItemCategory;
  color: ItemColor;
};

/** 解析の段階。 */
export const analysisSteps = ['画像の読み込み', 'アイテムの検出', '情報の抽出'] as const;
