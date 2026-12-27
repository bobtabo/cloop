/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { WeatherForecastDetailDto } from '../../application/weather/dto/weather-forecast-detail-dto';
import { WeatherForecastDetail } from '../../application/weather/weather-forecast-detail';
import { WeatherService, type WeatherServiceDeps } from '../../application/weather/weather-service';
import { assign } from '../../support/mappers/assign';
import type { AppEnv } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { WeatherResponse } from '../response/weather-response';

export type WeatherControllerDeps = Omit<WeatherServiceDeps, 'logger'>;

/**
 * 気象の API の Controller クラスです（#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WeatherController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: WeatherControllerDeps) {}

  /**
   * 天気予報を返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 天気予報の応答
   */
  async forecast(c: Context<AppEnv>) {
    const dto = assign(new WeatherForecastDetailDto(), { ...c.get('input').query, userId: requireUserId(c) });
    const service = new WeatherService({ ...this.deps, logger: c.get('logger') });
    return c.json(WeatherResponse.forecast(await new WeatherForecastDetail(service).execute(dto)));
  }
}
