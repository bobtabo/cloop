/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type DateString, type Region, today, tomorrow } from '@cloop/shared';

import { BusinessRuleError } from '../../support/errors/business-rule-error';
import { UserSettingCondition } from '../../domain/user/condition/user-setting-condition';
import type { UserSettingRepository } from '../../domain/user/repository/user-setting-repository';
import type { WeatherProvider } from '../../domain/weather/gateway/weather-provider';
import { WeatherForecastVo } from '../../domain/weather/valueobject/weather-forecast-vo';
import type { WeatherObservationVo } from '../../domain/weather/valueobject/weather-observation-vo';
import type { Cache } from '../../support/cache/cache';
import type { Logger } from '../../support/logging/logger';
import { userGone } from '../user/user-service';

/** 天気予報のキャッシュの保持期間（秒）。地域・日付で全ユーザーが共有する（#23・#35）。 */
export const FORECAST_CACHE_TTL_SECONDS = 60 * 60;

/**
 * 天気予報のキャッシュのキー（ユーザーに紐づかない）を作ります。
 *
 * @param region - 活動地域
 * @param date - 日付
 * @returns キャッシュのキー
 */
export const forecastCacheKey = (region: Region, date: DateString) => `weather-forecast:${region}:${date}`;

export type WeatherServiceDeps = {
  weather: WeatherProvider;
  /** 使えなくても続けられるキャッシュ（optionalCache で包んだもの）。 */
  cache: Cache;
  userSettings: Pick<UserSettingRepository, 'findById'>;
  now: () => Date;
  logger: Logger;
};

/**
 * 気象のユースケースに共通の処理をまとめる Service クラスです（#35）。天気予報の提案のジョブ（#137）・着用履歴（#138）からも使います。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WeatherService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: WeatherServiceDeps) {}

  /**
   * 今日（日本時間）を返します。
   *
   * @returns 今日の日付
   */
  today(): DateString {
    return today({ now: this.deps.now });
  }

  /**
   * 利用設定の活動地域を返します。
   *
   * @param userId - ユーザー ID
   * @returns 活動地域
   * @throws BusinessRuleError 活動地域が未設定のとき（region_not_set）
   * @throws UnauthenticatedError ユーザーがいないとき
   */
  async settingRegion(userId: number): Promise<Region> {
    const setting = await this.deps.userSettings.findById(new UserSettingCondition({ userId }));
    if (setting === null) throw userGone();
    if (setting.region === null) throw new BusinessRuleError('region_not_set');
    return setting.region;
  }

  /**
   * 活動地域・日付の天気予報を返します（今日・明日だけ）。キャッシュがあれば外部 API を呼びません。
   *
   * @param region - 活動地域
   * @param date - 日付
   * @returns 天気予報
   * @throws BusinessRuleError 今日・明日でないとき（date_out_of_range）
   * @throws ExternalServiceError 気象を取得できないとき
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
   * 着用日の気象を取得します（着用履歴の登録・着用日や活動地域の変更時）。
   *
   * 取得できなかったときは null を返し、着用履歴の保存は続けてもらいます（#33・#35）。
   *
   * @param region - 活動地域
   * @param date - 日付
   * @returns 着用日の気象。取得できなければ null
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
