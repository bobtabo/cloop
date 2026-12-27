/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Color } from '@cloop/shared';
import type { ImageSourcePropType } from 'react-native';

import type { ItemCategory, ItemColor } from '@/features/closet';

/** 登録に使う画像の取得方法。 */
export type PhotoSource = 'camera' | 'album';

/** アイテムのカラー（登録時に選ぶ候補。区分値のコード。表示名・見本の色は Color で取る）。 */
export const itemColors = Color.codes;
export type { ItemColor };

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
