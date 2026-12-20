import type { ImageSourcePropType } from 'react-native';

import type { ItemCategory } from '@/features/closet';

/** 着用シーン（#3） */
export const wearScenes = ['通勤・仕事', '休日', '外出'] as const;
export type WearScene = (typeof wearScenes)[number];

/** 暑さ／寒さに対する評価（体感評価。#3 §4.1） */
export const wearFeelings = ['暑かった', '少し暑かった', 'ちょうど良かった', '少し寒かった', '寒かった'] as const;
export type WearFeeling = (typeof wearFeelings)[number];

/** 天候 */
export const weatherConditions = ['晴れ', 'くもり', '雨', '雪'] as const;
export type WeatherCondition = (typeof weatherConditions)[number];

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
  area: string;
  scene?: WearScene;
  weather?: WearWeather;
  feeling?: WearFeeling;
  /** 服装に対する満足度（星 5 段階） */
  satisfaction?: Satisfaction;
  memo?: string;
};
