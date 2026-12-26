// 気象（#35「気象情報連携」）。天気予報はテーブルにせず外部 API から取得し、着用時の気象は着用履歴に保存する（#20）。
import type { DateString, Region, WeatherCondition } from '@cloop/shared';

/** 天気予報（活動地域・日付の 1 日分。取得できなかった項目は null）。 */
export type WeatherForecast = {
  region: Region;
  date: DateString;
  weatherCondition: WeatherCondition | null;
  highCelsius: number | null;
  lowCelsius: number | null;
  /** 降水確率（%）。 */
  precipitationProbability: number | null;
  humidityPercent: number | null;
  windSpeedMps: number | null;
};

/** 着用日の気象（1 日分。取得できなかった項目は null）。 */
export type WeatherObservation = {
  weatherCondition: WeatherCondition | null;
  highCelsius: number | null;
  lowCelsius: number | null;
  precipitationMm: number | null;
  humidityPercent: number | null;
  windSpeedMps: number | null;
  /** 気象情報の取得日時。 */
  observedAt: Date;
};
