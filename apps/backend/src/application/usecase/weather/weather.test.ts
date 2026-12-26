import { describe, expect, it } from 'vitest';

import { ExternalServiceError } from '../../../domain/error';
import { FakeWeatherProvider } from '../../../test/fakes';
import { captureLogger } from '../../../test/helpers';
import { observeWeather } from './weather';

describe('observeWeather', () => {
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
