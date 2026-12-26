import { Hono } from 'hono';

import type { DateString, Region } from '@cloop/shared';
import { type ForecastDeps, getForecast } from '../../application/usecase/weather/weather';
import type { SettingsRepository } from '../../domain/account';
import type { WeatherForecast } from '../../domain/weather';
import type { AppEnv } from '../http/env';
import { type Authenticator, requireUserId } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/** 天気予報の応答（API の形）。 */
export const toWeatherForecastResponse = (forecast: WeatherForecast) => ({
  region: forecast.region,
  date: forecast.date,
  weather_condition: forecast.weatherCondition,
  high_celsius: forecast.highCelsius,
  low_celsius: forecast.lowCelsius,
  precipitation_probability: forecast.precipitationProbability,
  humidity_percent: forecast.humidityPercent,
  wind_speed_mps: forecast.windSpeedMps,
});

/** 天気予報の API（#35）。 */
export function weatherRoute(deps: ForecastDeps & { settings: SettingsRepository; authenticate: Authenticator }) {
  return new Hono<AppEnv>().get('/weather/forecast', deps.authenticate, validate('getWeatherForecast'), async (c) => {
    const query = c.get('input').query as { region?: Region; date?: DateString };
    const forecast = await getForecast(deps, requireUserId(c), { region: query.region, date: query.date });
    return c.json(toWeatherForecastResponse(forecast));
  });
}
