import { type DateString, type Region, today, tomorrow } from '@cloop/shared';

import type { SettingsRepository } from '../../../domain/account';
import { BusinessRuleError, UnauthenticatedError } from '../../../domain/error';
import type { WeatherForecast, WeatherObservation } from '../../../domain/weather';
import type { Cache } from '../../port/cache';
import type { Logger } from '../../port/logger';
import type { WeatherProvider } from '../../port/weather';

/** 天気予報のキャッシュの保持期間（秒）。地域・日付で全ユーザーが共有する（#23・#35）。 */
export const FORECAST_CACHE_TTL_SECONDS = 60 * 60;

/** 天気予報のキャッシュのキー（ユーザーに紐づかない）。 */
export const forecastCacheKey = (region: Region, date: DateString) => `weather-forecast:${region}:${date}`;

export type ForecastDeps = {
  weather: WeatherProvider;
  /** 使えなくても続けられるキャッシュ（optionalCache で包んだもの）。 */
  cache: Cache;
  now: () => Date;
};

/**
 * 活動地域・日付の天気予報（今日・明日だけ）。キャッシュがあれば外部 API を呼ばない。
 * 提案のジョブからも使う。日付が今日・明日でなければ date_out_of_range。
 */
export async function forecastFor(deps: ForecastDeps, region: Region, date: DateString): Promise<WeatherForecast> {
  const clock = { now: deps.now };
  if (date !== today(clock) && date !== tomorrow(clock)) {
    throw new BusinessRuleError('date_out_of_range');
  }
  const key = forecastCacheKey(region, date);
  const cached = await deps.cache.get<WeatherForecast>(key);
  if (cached) return cached;
  const forecast = await deps.weather.forecast(region, date);
  await deps.cache.set(key, forecast, FORECAST_CACHE_TTL_SECONDS);
  return forecast;
}

/**
 * 天気予報の画面の予報（ホーム・提案条件）。
 * 活動地域は、指定がなければ利用設定の活動地域（どちらもなければ region_not_set）。日付は、指定がなければ今日。
 */
export async function getForecast(
  deps: ForecastDeps & { settings: SettingsRepository },
  userId: number,
  input: { region?: Region; date?: DateString },
): Promise<WeatherForecast> {
  let region = input.region ?? null;
  if (region === null) {
    const settings = await deps.settings.find(userId);
    if (settings === null) throw new UnauthenticatedError('user_not_found');
    region = settings.region;
  }
  if (region === null) throw new BusinessRuleError('region_not_set');
  return forecastFor(deps, region, input.date ?? today({ now: deps.now }));
}

/**
 * 着用日の気象（着用履歴の登録・着用日や活動地域の変更時）。
 * 取得できなかったときは null を返し、着用履歴の保存は続けてもらう（#33・#35）。
 */
export async function observeWeather(
  deps: { weather: WeatherProvider; logger: Logger },
  region: Region,
  date: DateString,
): Promise<WeatherObservation | null> {
  try {
    return await deps.weather.observe(region, date);
  } catch (error) {
    deps.logger.warn('weather_observation_failed', { region, date, error });
    return null;
  }
}
