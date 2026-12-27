/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { ExternalServiceError } from '../../../src/errors/external-service-error';
import { MemoryCache } from '../../helpers/auth-fakes';
import { FakeWeatherProvider } from '../../helpers/fakes';
import { captureLogger } from '../../helpers/test-helpers';
import { WeatherService } from '../../../src/application/weather/weather-service';

const observeWeather = (
  deps: { weather: FakeWeatherProvider; logger: ReturnType<typeof captureLogger>['logger'] },
  region: 'tokyo',
  date: string,
) =>
  new WeatherService({
    ...deps,
    cache: new MemoryCache(),
    userSettings: { findById: () => Promise.resolve(null) },
    now: () => new Date(),
  }).observe(region, date);

describe('WeatherService.observe', () => {
  it('着用日の気象を返す', async () => {
    const weather = new FakeWeatherProvider();
    const { logger } = captureLogger();
    const observation = await observeWeather({ weather, logger }, 'tokyo', '2026-12-20');
    expect(observation).toMatchObject({ weatherCondition: 'rainy', precipitationMm: 8.5 });
    expect(weather.calls).toEqual([{ kind: 'observe', region: 'tokyo', date: '2026-12-20' }]);
  });

  it('取得できなかったら null を返し、warn のログを出す', async () => {
    const weather = new FakeWeatherProvider();
    weather.failure = new ExternalServiceError('open_meteo');
    const { logger, lines } = captureLogger();
    expect(await observeWeather({ weather, logger }, 'tokyo', '2026-12-20')).toBeNull();
    expect(lines).toContainEqual(
      expect.objectContaining({ level: 'warn', message: 'weather_observation_failed', region: 'tokyo' }),
    );
  });
});
