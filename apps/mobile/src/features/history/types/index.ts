/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling, Scene, WeatherCondition as WeatherConditionEnum, type CodeOf } from '@cloop/shared';
import type { ImageSourcePropType } from 'react-native';

import type { ItemCategory } from '@/features/closet';
import type { Region } from '@/features/mypage/types';

/** 着用シーン（#3。区分値のコード。表示名は Scene.label で取る） */
export const wearScenes = Scene.codes;
export type WearScene = CodeOf<typeof Scene>;

/** 暑さ／寒さに対する評価（体感評価。#3 §4.1。表示名は Feeling.label で取る） */
export const wearFeelings = Feeling.codes;
export type WearFeeling = CodeOf<typeof Feeling>;

/** 天候（表示名は WeatherCondition.label で取る） */
export const weatherConditions = WeatherConditionEnum.codes;
export type WeatherCondition = CodeOf<typeof WeatherConditionEnum>;

/** 服装に対する満足度（星 5 段階。#3 §4.2） */
export type Satisfaction = 1 | 2 | 3 | 4 | 5;

/** 着用時の気象情報（実際の観測値。#3 §2.1） */
export type WearWeather = {
  condition: WeatherCondition;
  highCelsius: number;
  lowCelsius: number;
};

/**
 * 着用したアイテム。記録した時点の内容を保持する
 * （クローゼットからアイテムを削除しても、着用履歴では参照できるようにする。#3 §6）。
 */
export type WornItem = {
  id: string;
  name: string;
  category: ItemCategory;
  image?: ImageSourcePropType;
};

/** 着用履歴（#3 §2）。評価は後から登録できるため任意。 */
export type WearRecord = {
  id: string;
  /** 着用日（YYYY-MM-DD） */
  date: string;
  items: WornItem[];
  /** 活動地域（区分値のコード。表示名は Region.label で取る） */
  area: Region;
  scene?: WearScene;
  weather?: WearWeather;
  feeling?: WearFeeling;
  /** 服装に対する満足度（星 5 段階） */
  satisfaction?: Satisfaction;
  memo?: string;
};
