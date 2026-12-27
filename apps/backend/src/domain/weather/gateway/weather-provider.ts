/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Region } from '@cloop/shared';

import type { WeatherForecastVo } from '../valueobject/weather-forecast-vo';
import type { WeatherObservationVo } from '../valueobject/weather-observation-vo';

/**
 * 気象の取得のインターフェースです（#35「気象情報連携」。実装は Open-Meteo）。
 *
 * 呼び出しの失敗・タイムアウト・応答の形の違いは ExternalServiceError（503）にします。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface WeatherProvider {
  /**
   * 活動地域・日付の天気予報を取得します。
   *
   * @param region - 活動地域
   * @param date - 日付
   * @returns 天気予報
   */
  forecast(region: Region, date: DateString): Promise<WeatherForecastVo>;
  /**
   * 活動地域の着用日（過去・今日の日付）の気象を取得します。
   *
   * @param region - 活動地域
   * @param date - 日付
   * @returns 着用日の気象
   */
  observe(region: Region, date: DateString): Promise<WeatherObservationVo>;
}
