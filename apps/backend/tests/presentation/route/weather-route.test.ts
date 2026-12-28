/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { FORECAST_CACHE_TTL_SECONDS } from '../../../src/application/weather/weather-service';
import { ExternalServiceError } from '../../../src/errors/external-service-error';
import { UserSetting } from '../../../src/domain/user/entity/user-setting';
import { fakeAuthDeps, MemoryCache } from '../../helpers/auth-fakes';
import { FakeWeatherProvider } from '../../helpers/fakes';
import { testApp } from '../../helpers/test-helpers';

/**
 * 日本時間 2026-12-26 の昼。
 * 今日は 12-26、明日は 12-27。
 */
const NOW = new Date('2026-12-26T12:00:00+09:00');

function setup(region: 'tokyo' | null = 'tokyo') {
  const auth = fakeAuthDeps(() => NOW);
  auth.store.settings.set(
    1,
    new UserSetting({ userId: 1, region, temperatureTendency: 'normal', lifestyle: null, version: 1, updatedAt: NOW }),
  );
  const weather = new FakeWeatherProvider();
  const cache = new MemoryCache(() => NOW);
  const { app, lines } = testApp({ auth, weather, sharedCache: cache, now: () => NOW });
  const get = (query = '', user = '1') =>
    app.request(`/api/weather/forecast${query}`, { headers: { 'X-Test-User': user } });
  return { get, weather, cache, lines };
}

describe('GET /weather/forecast', () => {
  it('省略時は利用設定の活動地域・今日の予報を返す', async () => {
    const { get, weather } = setup();
    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      region: 'tokyo',
      date: '2026-12-26',
      weather_condition: 'sunny',
      high_celsius: 12.5,
      low_celsius: 3.1,
      precipitation_probability: 10,
      humidity_percent: 55,
      wind_speed_mps: 2.4,
    });
    expect(weather.calls).toEqual([{ kind: 'forecast', region: 'tokyo', date: '2026-12-26' }]);
  });

  it('指定の活動地域・明日の予報を返す（利用設定が未設定でもよい）', async () => {
    const { get, weather } = setup(null);
    const res = await get('?region=osaka&date=2026-12-27');
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ region: 'osaka', date: '2026-12-27' });
    expect(weather.calls).toEqual([{ kind: 'forecast', region: 'osaka', date: '2026-12-27' }]);
  });

  it('地域・日付ごとにキャッシュし、2 回目は外部 API を呼ばない', async () => {
    const { get, weather, cache } = setup();
    expect((await get()).status).toBe(200);
    expect((await get('?region=tokyo&date=2026-12-26')).status).toBe(200);
    expect(weather.calls).toHaveLength(1);
    expect(cache.entries.get('weather-forecast:tokyo:2026-12-26')?.expiresAt).toBe(
      NOW.getTime() + FORECAST_CACHE_TTL_SECONDS * 1000,
    );
    // 別の日付は別のキー
    expect((await get('?date=2026-12-27')).status).toBe(200);
    expect(weather.calls).toHaveLength(2);
  });

  it.each(['2026-12-25', '2026-12-28'])('今日・明日以外の日付（%s）は 400 date_out_of_range', async (date) => {
    const { get, weather } = setup();
    const res = await get(`?date=${date}`);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message: 'date_out_of_range' });
    expect(weather.calls).toHaveLength(0);
  });

  it('活動地域が指定も利用設定もなければ 400 region_not_set', async () => {
    const { get } = setup(null);
    const res = await get();
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message: 'region_not_set' });
  });

  it('形式の違う値は 400', async () => {
    const { get } = setup();
    expect((await get('?region=atlantis')).status).toBe(400);
    expect((await get('?date=2026-13-01')).status).toBe(400);
  });

  it('ユーザーがいなければ 401', async () => {
    const { get } = setup();
    const res = await get('', '99');
    expect(res.status).toBe(401);
  });

  it('気象の取得に失敗したら 503 にし、キャッシュしない', async () => {
    const { get, weather, cache } = setup();
    weather.failure = new ExternalServiceError('open_meteo');
    const res = await get();
    expect(res.status).toBe(503);
    expect(cache.entries.size).toBe(0);
  });
});
