/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WeatherForecastVo } from '../../domain/weather/valueobject/weather-forecast-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 気象の API の応答の Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WeatherResponse {
  /**
   * 天気予報（OpenAPI の WeatherForecast）の応答を作ります。
   *
   * @param vo - 値オブジェクト
   * @returns 天気予報の応答の本文
   */
  static forecast(vo: WeatherForecastVo) {
    return toSnakeCase(vo);
  }
}
