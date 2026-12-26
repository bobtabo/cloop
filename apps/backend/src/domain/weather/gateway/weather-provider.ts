import type { DateString, Region } from '@cloop/shared';

import type { WeatherForecastVo } from '../valueobject/weather-forecast-vo';
import type { WeatherObservationVo } from '../valueobject/weather-observation-vo';

/**
 * 気象の取得（#35「気象情報連携」。実装は Open-Meteo）。
 * 呼び出しの失敗・タイムアウト・応答の形の違いは ExternalServiceError（503）にする。
 */
export interface WeatherProvider {
  /** 活動地域・日付の天気予報。 */
  forecast(region: Region, date: DateString): Promise<WeatherForecastVo>;
  /** 活動地域の着用日の気象（過去・今日の日付）。 */
  observe(region: Region, date: DateString): Promise<WeatherObservationVo>;
}
