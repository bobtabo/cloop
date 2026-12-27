/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { ExternalServiceError } from '../../../../src/errors/external-service-error';
import type { ExternalFetch, ExternalFetchOptions } from '../../../../src/infrastructure/gateway/common/external-fetch';
import {
  OpenMeteoWeatherProvider,
  weatherConditionFromCode,
} from '../../../../src/infrastructure/gateway/open-meteo/open-meteo-weather-provider';

const NOW = new Date('2026-12-26T03:00:00Z');

type Call = { url: URL; options: ExternalFetchOptions };

/** 呼び出しを記録し、順に応答を返す fetch。 */
function fakeFetch(...responses: (Response | Error)[]): { fetch: ExternalFetch; calls: Call[] } {
  const calls: Call[] = [];
  const fetch: ExternalFetch = (input, _init, options) => {
    calls.push({ url: new URL(input), options });
    const next = responses.shift();
    if (!next) throw new Error('応答がありません');
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next);
  };
  return { fetch, calls };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const forecastBody = {
  daily: {
    time: ['2026-12-26'],
    weather_code: [61],
    temperature_2m_max: [7.0],
    temperature_2m_min: [1.7],
    precipitation_probability_max: [84],
    relative_humidity_2m_mean: [54.4],
    wind_speed_10m_max: [3.49],
  },
};

const observationBody = {
  daily: {
    time: ['2026-12-25'],
    weather_code: [71],
    temperature_2m_max: [6.8],
    temperature_2m_min: [-0.5],
    precipitation_sum: [11.9],
    relative_humidity_2m_mean: [89],
    wind_speed_10m_max: [2.82],
  },
};

describe('weatherConditionFromCode', () => {
  it.each([
    [0, 'sunny'],
    [1, 'sunny'],
    [2, 'cloudy'],
    [3, 'cloudy'],
    [45, 'cloudy'],
    [48, 'cloudy'],
    [51, 'rainy'],
    [61, 'rainy'],
    [67, 'rainy'],
    [80, 'rainy'],
    [82, 'rainy'],
    [95, 'rainy'],
    [99, 'rainy'],
    [71, 'snowy'],
    [77, 'snowy'],
    [85, 'snowy'],
    [86, 'snowy'],
    [4, null],
    [100, null],
    [null, null],
  ])('%s → %s', (code, expected) => {
    expect(weatherConditionFromCode(code)).toBe(expected);
  });
});

describe('OpenMeteoWeatherProvider.forecast', () => {
  it('活動地域の緯度・経度・日本時間・m/s で問い合わせ、1 日分を正規化する', async () => {
    const { fetch, calls } = fakeFetch(json(forecastBody));
    const provider = new OpenMeteoWeatherProvider({ fetch, now: () => NOW });
    expect(await provider.forecast('tokyo', '2026-12-26')).toEqual({
      region: 'tokyo',
      date: '2026-12-26',
      weatherCondition: 'rainy',
      highCelsius: 7,
      lowCelsius: 1.7,
      precipitationProbability: 84,
      humidityPercent: 54,
      windSpeedMps: 3.49,
    });
    const call = calls[0];
    if (!call) throw new Error('呼び出されていません');
    expect(call.url.origin + call.url.pathname).toBe('https://api.open-meteo.com/v1/forecast');
    expect(Object.fromEntries(call.url.searchParams)).toEqual({
      latitude: '35.6895',
      longitude: '139.6917',
      daily:
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,relative_humidity_2m_mean,wind_speed_10m_max',
      timezone: 'Asia/Tokyo',
      wind_speed_unit: 'ms',
      start_date: '2026-12-26',
      end_date: '2026-12-26',
    });
    expect(call.options).toMatchObject({ service: 'open_meteo', retries: 1 });
    expect(call.options.timeoutMs).toBeGreaterThan(0);
  });

  it('欠けた値は null にする', async () => {
    const { fetch } = fakeFetch(json({ daily: { time: ['2026-12-26'], weather_code: [null] } }));
    const provider = new OpenMeteoWeatherProvider({ fetch, now: () => NOW });
    expect(await provider.forecast('tokyo', '2026-12-26')).toEqual({
      region: 'tokyo',
      date: '2026-12-26',
      weatherCondition: null,
      highCelsius: null,
      lowCelsius: null,
      precipitationProbability: null,
      humidityPercent: null,
      windSpeedMps: null,
    });
  });

  it.each([
    ['4xx の応答', json({ error: true, reason: 'bad' }, 400)],
    ['daily がない', json({})],
    ['日付がない', json({ daily: { time: ['2026-12-27'] } })],
    ['JSON でない', new Response('<html>', { status: 200 })],
  ])('%s は 503（ExternalServiceError）', async (_label, response) => {
    const { fetch } = fakeFetch(response);
    const provider = new OpenMeteoWeatherProvider({ fetch, now: () => NOW });
    const error = await provider.forecast('tokyo', '2026-12-26').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ExternalServiceError);
    expect((error as ExternalServiceError).kind).toBe('external_service');
  });

  it('利用枠の超過（429）も 503 にする', async () => {
    const { fetch } = fakeFetch(new ExternalServiceError('open_meteo', { rateLimited: true }));
    const provider = new OpenMeteoWeatherProvider({ fetch, now: () => NOW });
    const error = await provider.forecast('tokyo', '2026-12-26').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ExternalServiceError);
    expect((error as ExternalServiceError).kind).toBe('external_service');
  });
});

describe('OpenMeteoWeatherProvider.observe', () => {
  it('解析値（Historical Forecast API）から着用日の気象を取得する', async () => {
    const { fetch, calls } = fakeFetch(json(observationBody));
    const provider = new OpenMeteoWeatherProvider({ fetch, now: () => NOW });
    expect(await provider.observe('tokyo', '2026-12-25')).toEqual({
      weatherCondition: 'snowy',
      highCelsius: 6.8,
      lowCelsius: -0.5,
      precipitationMm: 11.9,
      humidityPercent: 89,
      windSpeedMps: 2.82,
      observedAt: NOW,
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url.host).toBe('historical-forecast-api.open-meteo.com');
    expect(calls[0]?.url.searchParams.get('daily')).toContain('precipitation_sum');
  });

  it('解析値の期間外（400）は、再解析値（Historical Weather API）で取り直す', async () => {
    const { fetch, calls } = fakeFetch(
      json({ error: true, reason: 'out of allowed range' }, 400),
      json({ daily: { ...observationBody.daily, time: ['2015-06-01'] } }),
    );
    const provider = new OpenMeteoWeatherProvider({ fetch, now: () => NOW });
    expect(await provider.observe('tokyo', '2015-06-01')).toMatchObject({ weatherCondition: 'snowy' });
    expect(calls.map((call) => call.url.host)).toEqual([
      'historical-forecast-api.open-meteo.com',
      'archive-api.open-meteo.com',
    ]);
  });

  it('通信の失敗はそのまま ExternalServiceError にする', async () => {
    const { fetch } = fakeFetch(new ExternalServiceError('open_meteo'));
    const provider = new OpenMeteoWeatherProvider({ fetch, now: () => NOW });
    await expect(provider.observe('tokyo', '2026-12-25')).rejects.toBeInstanceOf(ExternalServiceError);
  });
});
