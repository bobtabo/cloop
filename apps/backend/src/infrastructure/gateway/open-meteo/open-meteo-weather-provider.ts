/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type DateString, Region, type WeatherCondition } from '@cloop/shared';

import { ExternalServiceError } from '../../../errors/external-service-error';
import type { WeatherProvider } from '../../../domain/weather/gateway/weather-provider';
import { WeatherForecastVo } from '../../../domain/weather/valueobject/weather-forecast-vo';
import { WeatherObservationVo } from '../../../domain/weather/valueobject/weather-observation-vo';
import type { ExternalFetch } from '../common/external-fetch';

const SERVICE = 'open_meteo';

/** Open-Meteo の呼び出し先（#35、非商用の無料枠は API キーなし）。 */
export const OPEN_METEO_ENDPOINTS = {
  /** 予報（Forecast API）。 */
  forecast: 'https://api.open-meteo.com/v1/forecast',
  /** 予報モデルの解析値（Historical Forecast API、遅れなし）。 */
  historicalForecast: 'https://historical-forecast-api.open-meteo.com/v1/forecast',
  /**
   * 再解析値（Historical Weather API）。
   * 解析値の期間より前の日付に使う。
   */
  archive: 'https://archive-api.open-meteo.com/v1/archive',
} as const;

export type OpenMeteoEndpoints = { [K in keyof typeof OPEN_METEO_ENDPOINTS]: string };

/**
 * 1 回の呼び出しのタイムアウト（ミリ秒）。
 * 同期の API の中で呼ぶため短くする（#33）。
 */
const TIMEOUT_MS = 5_000;
/** 一時的な失敗の再試行の回数。 */
const RETRIES = 1;

const FORECAST_DAILY = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_probability_max',
  'relative_humidity_2m_mean',
  'wind_speed_10m_max',
] as const;

const OBSERVATION_DAILY = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_sum',
  'relative_humidity_2m_mean',
  'wind_speed_10m_max',
] as const;

/**
 * WMO の天気コードを、天候に対応付けます（#35）。
 * 0・1（快晴・晴れ）→ 晴れ、2・3・45・48（くもり・霧）→ くもり、霧雨・雨・にわか雨・雷雨 → 雨、雪・にわか雪 → 雪 です。
 *
 * @param code - WMO の天気コード
 * @returns 天候。
 * 未知のコード・null は null
 */
export function weatherConditionFromCode(code: number | null): WeatherCondition | null {
  if (code === null) return null;
  if (code === 0 || code === 1) return 'sunny';
  if (code === 2 || code === 3 || code === 45 || code === 48) return 'cloudy';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99)) return 'rainy';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snowy';
  return null;
}

type DailyValues = Record<string, unknown>;

/**
 * 応答の形の違い（外部サービスの不具合として 503 にする）のエラーを作ります。
 *
 * @param reason - 違いの内容
 * @returns 外部サービスのエラー
 */
const invalidResponse = (reason: string) =>
  new ExternalServiceError(SERVICE, { message: `invalid_open_meteo_response: ${reason}` });

/**
 * 応答の daily から、指定の日付の値を取り出します（列ごとの配列、日付の位置で引きます）。
 *
 * @param body - 応答の本文
 * @param date - 日付
 * @param fields - 取り出す項目
 * @returns 日付の値
 * @throws ExternalServiceError 応答の形が違う・日付が無いとき
 */
function pickDay(body: unknown, date: DateString, fields: readonly string[]): DailyValues {
  const daily = (body as { daily?: Record<string, unknown> } | null)?.daily;
  if (!daily || !Array.isArray(daily.time)) throw invalidResponse('daily');
  const index = daily.time.indexOf(date);
  if (index < 0) throw invalidResponse('date');
  const values: DailyValues = {};
  for (const field of fields) {
    const column = daily[field];
    values[field] = Array.isArray(column) ? column[index] : null;
  }
  return values;
}

/**
 * 値を数値にします。
 *
 * @param value - 値
 * @returns 数値。
 * 数値でなければ null
 */
const numberOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/**
 * 値を整数に丸めます（%）。
 *
 * @param value - 値
 * @returns 整数。
 * 数値でなければ null
 */
const integerOrNull = (value: unknown): number | null => {
  const number = numberOrNull(value);
  return number === null ? null : Math.round(number);
};

/**
 * Open-Meteo の気象の取得のクラスです（#35）。
 * 日付は日本時間で問い合わせ、風速は m/s で受け取ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class OpenMeteoWeatherProvider implements WeatherProvider {
  /**
   * コンストラクタです。
   *
   * @param deps - 外部 API の呼び出し・現在の日時
   * @param endpoints - 呼び出し先の URL
   */
  constructor(
    private readonly deps: { fetch: ExternalFetch; now: () => Date },
    private readonly endpoints: OpenMeteoEndpoints = OPEN_METEO_ENDPOINTS,
  ) {}

  /**
   * {@inheritDoc WeatherProvider.forecast}
   */
  async forecast(region: Region, date: DateString): Promise<WeatherForecastVo> {
    const response = await this.get(this.endpoints.forecast, region, date, FORECAST_DAILY);
    if (!response.ok) throw invalidResponse(`status ${response.status}`);
    const day = pickDay(await this.json(response), date, FORECAST_DAILY);
    // Open-Meteo の日の項目名を、値オブジェクトの項目に対応付ける
    return new WeatherForecastVo({
      region,
      date,
      weatherCondition: weatherConditionFromCode(numberOrNull(day.weather_code)),
      highCelsius: numberOrNull(day.temperature_2m_max),
      lowCelsius: numberOrNull(day.temperature_2m_min),
      precipitationProbability: integerOrNull(day.precipitation_probability_max),
      humidityPercent: integerOrNull(day.relative_humidity_2m_mean),
      windSpeedMps: numberOrNull(day.wind_speed_10m_max),
    });
  }

  /**
   * {@inheritDoc WeatherProvider.observe}
   */
  async observe(region: Region, date: DateString): Promise<WeatherObservationVo> {
    let response = await this.get(this.endpoints.historicalForecast, region, date, OBSERVATION_DAILY);
    if (response.status === 400) {
      // 解析値の期間より前の日付（期間外は 400）は、再解析値で取り直す
      response = await this.get(this.endpoints.archive, region, date, OBSERVATION_DAILY);
    }
    if (!response.ok) throw invalidResponse(`status ${response.status}`);
    const day = pickDay(await this.json(response), date, OBSERVATION_DAILY);
    return new WeatherObservationVo({
      weatherCondition: weatherConditionFromCode(numberOrNull(day.weather_code)),
      highCelsius: numberOrNull(day.temperature_2m_max),
      lowCelsius: numberOrNull(day.temperature_2m_min),
      precipitationMm: numberOrNull(day.precipitation_sum),
      humidityPercent: integerOrNull(day.relative_humidity_2m_mean),
      windSpeedMps: numberOrNull(day.wind_speed_10m_max),
      observedAt: this.deps.now(),
    });
  }

  /**
   * 活動地域の緯度・経度で、日の値を問い合わせます。
   *
   * @param endpoint - 呼び出し先の URL
   * @param region - 活動地域
   * @param date - 日付
   * @param daily - 取り出す日の項目
   * @returns 応答
   */
  private async get(endpoint: string, region: Region, date: DateString, daily: readonly string[]) {
    const { latitude, longitude } = Region.get(region);
    const url = new URL(endpoint);
    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      daily: daily.join(','),
      timezone: 'Asia/Tokyo',
      wind_speed_unit: 'ms',
      start_date: date,
      end_date: date,
    }).toString();
    try {
      return await this.deps.fetch(
        url,
        { method: 'GET' },
        { service: SERVICE, timeoutMs: TIMEOUT_MS, retries: RETRIES },
      );
    } catch (error) {
      // 利用枠の超過（429）も、利用者には外部サービスの障害（503）として返す（#33）
      if (error instanceof ExternalServiceError && error.kind === 'rate_limited') {
        throw new ExternalServiceError(SERVICE, { message: 'open_meteo_rate_limited', cause: error });
      }
      throw error;
    }
  }

  /**
   * 本文を JSON として読みます。
   *
   * @param response - 応答
   * @returns 本文の値
   * @throws ExternalServiceError JSON として読めないとき
   */
  private async json(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch (error) {
      throw new ExternalServiceError(SERVICE, { message: 'invalid_open_meteo_response: json', cause: error });
    }
  }
}
