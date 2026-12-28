/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type {
  Category,
  Color,
  DateString,
  Feeling,
  Lifestyle,
  Region,
  Scene,
  TemperatureTendency,
  Thickness,
  WeatherCondition,
} from '@cloop/shared';

import type { WeatherForecastVo } from '../weather/valueobject/weather-forecast-vo';
import type { SuggestionPlan } from './suggestion-plan';
import type { SuggestionRegeneration } from './suggestion-regeneration';

/** AI に渡すアイテム（属性だけ、画像・購入の情報・メモは渡さない、#35）。 */
export type SuggestionInputItem = {
  id: number;
  name: string;
  category: Category;
  color: Color | null;
  pattern: string | null;
  material: string | null;
  thickness: Thickness | null;
  brand: string | null;
  isFavorite: boolean;
};

/** AI に渡す着用履歴（論理削除済みのアイテムも、記録したときの名前・カテゴリーで渡す）。 */
export type SuggestionInputWearRecord = {
  wornOn: DateString;
  region: Region;
  scene: Scene | null;
  weatherCondition: WeatherCondition | null;
  highCelsius: number | null;
  lowCelsius: number | null;
  precipitationMm: number | null;
  humidityPercent: number | null;
  windSpeedMps: number | null;
  feeling: Feeling | null;
  satisfaction: number | null;
  memo: string | null;
  items: { id: number; name: string; category: Category }[];
};

/** 提案・再提案で AI に渡す情報（#35「AI コーディネート提案・再提案」の入力）。 */
export type SuggestionInput = {
  condition: {
    targetDate: DateString;
    scene: Scene | null;
    wantedItemIds: number[];
    avoidedItemIds: number[];
  };
  weather: WeatherForecastVo;
  user: { temperatureTendency: TemperatureTendency; lifestyle: Lifestyle | null };
  items: SuggestionInputItem[];
  wearHistory: SuggestionInputWearRecord[];
  /** 直前の提案結果（再提案のときだけ渡す）。 */
  previous: SuggestionPlan | null;
  /** 再提案の指定（再提案のときだけ渡す）。 */
  regeneration: SuggestionRegeneration | null;
};
