import type { Context } from 'hono';

import { WeatherForecastDetailDto } from '../../application/usecase/weather/dto/weather-forecast-detail-dto';
import { WeatherForecastDetail } from '../../application/usecase/weather/weather-forecast-detail';
import { WeatherService, type WeatherServiceDeps } from '../../application/usecase/weather/weather-service';
import { assign } from '../../support/mappers/assign';
import type { AppEnv } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { WeatherResponse } from '../response/weather-response';

export type WeatherControllerDeps = Omit<WeatherServiceDeps, 'logger'>;

/** 気象の API（#35）。 */
export class WeatherController {
  constructor(private readonly deps: WeatherControllerDeps) {}

  async forecast(c: Context<AppEnv>) {
    const dto = assign(new WeatherForecastDetailDto(), { ...c.get('input').query, userId: requireUserId(c) });
    const service = new WeatherService({ ...this.deps, logger: c.get('logger') });
    return c.json(WeatherResponse.forecast(await new WeatherForecastDetail(service).execute(dto)));
  }
}
