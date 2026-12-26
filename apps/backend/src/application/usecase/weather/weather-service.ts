import { type DateString, type Region, today, tomorrow } from '@cloop/shared';

import { BusinessRuleError } from '../../../domain/error';
import { UserSettingCondition } from '../../../domain/user/condition/user-setting-condition';
import type { UserSettingRepository } from '../../../domain/user/repository/user-setting-repository';
import type { WeatherProvider } from '../../../domain/weather/gateway/weather-provider';
import { WeatherForecastVo } from '../../../domain/weather/valueobject/weather-forecast-vo';
import type { WeatherObservationVo } from '../../../domain/weather/valueobject/weather-observation-vo';
import type { Cache } from '../../../support/cache/cache';
import type { Logger } from '../../../support/logging/logger';
import { userGone } from '../user/user-service';

/** 天気予報のキャッシュの保持期間（秒）。地域・日付で全ユーザーが共有する（#23・#35）。 */
export const FORECAST_CACHE_TTL_SECONDS = 60 * 60;

/** 天気予報のキャッシュのキー（ユーザーに紐づかない）。 */
export const forecastCacheKey = (region: Region, date: DateString) => `weather-forecast:${region}:${date}`;

export type WeatherServiceDeps = {
  weather: WeatherProvider;
  /** 使えなくても続けられるキャッシュ（optionalCache で包んだもの）。 */
  cache: Cache;
  userSettings: Pick<UserSettingRepository, 'findById'>;
  now: () => Date;
  logger: Logger;
};

/** 気象のユースケースに共通の処理（#35）。天気予報の提案のジョブ（#137）・着用履歴（#138）からも使う。 */
export class WeatherService {
  constructor(private readonly deps: WeatherServiceDeps) {}

  /** 今日（日本時間）。 */
  today(): DateString {
    return today({ now: this.deps.now });
  }

  /** 利用設定の活動地域（未設定は region_not_set。ユーザーがいなければ 401）。 */
  async settingRegion(userId: number): Promise<Region> {
    const setting = await this.deps.userSettings.findById(new UserSettingCondition({ userId }));
    if (setting === null) throw userGone();
    if (setting.region === null) throw new BusinessRuleError('region_not_set');
    return setting.region;
  }

  /**
   * 活動地域・日付の天気予報（今日・明日だけ。ほかは date_out_of_range）。キャッシュがあれば外部 API を呼ばない。
   */
  async forecast(region: Region, date: DateString): Promise<WeatherForecastVo> {
    const clock = { now: this.deps.now };
    if (date !== today(clock) && date !== tomorrow(clock)) {
      throw new BusinessRuleError('date_out_of_range');
    }
    const key = forecastCacheKey(region, date);
    const cached = await this.deps.cache.get<WeatherForecastVo>(key);
    if (cached) return new WeatherForecastVo(cached);
    const forecast = await this.deps.weather.forecast(region, date);
    await this.deps.cache.set(key, forecast, FORECAST_CACHE_TTL_SECONDS);
    return forecast;
  }

  /**
   * 着用日の気象（着用履歴の登録・着用日や活動地域の変更時）。
   * 取得できなかったときは null を返し、着用履歴の保存は続けてもらう（#33・#35）。
   */
  async observe(region: Region, date: DateString): Promise<WeatherObservationVo | null> {
    try {
      return await this.deps.weather.observe(region, date);
    } catch (error) {
      this.deps.logger.warn('weather_observation_failed', { region, date, error });
      return null;
    }
  }
}
