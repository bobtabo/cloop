import type { WeatherForecastVo } from '../../domain/weather/valueobject/weather-forecast-vo';
import { toSnakeCase } from '../../support/mappers/case';

/** 気象の API の応答。 */
export class WeatherResponse {
  /** 天気予報（OpenAPI の WeatherForecast）。 */
  static forecast(vo: WeatherForecastVo) {
    return toSnakeCase(vo);
  }
}
