/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMemoryTokenStore } from '@cloop/api';
import { today } from '@cloop/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Linking } from 'react-native';

import { AuthSessionProvider } from '../../../src/features/auth/hooks/AuthSessionProvider';
import { SETUP_ROUTE } from '../../../src/features/auth/hooks/useLogin';
import { HomeScreen } from '../../../src/features/home';
import { MockStoreProvider } from '../../../src/mocks/MockStore';
import { BASE, fakeFetch, json, type Handler } from '../../helpers/api';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<{ useEffect: (effect: () => void, deps: unknown[]) => void }>('react');
  return {
    router: { push: jest.fn(), navigate: jest.fn() },
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
  };
});
jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: () => true }));

const FORECAST = {
  region: 'tokyo',
  date: today(),
  weather_condition: 'sunny',
  high_celsius: 18.4,
  low_celsius: 8.6,
  precipitation_probability: 10,
  humidity_percent: 45,
  wind_speed_mps: 3.2,
};

/**
 * ホームを、偽物の API につないで描画します。
 *
 * @param routes - API の応答
 * @returns 送ったリクエスト
 */
async function renderHome(routes: Record<string, Handler>) {
  const api = fakeFetch({ 'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }), ...routes });
  await render(
    <AuthSessionProvider
      baseUrl={BASE}
      fetch={api.fetch}
      tokenStore={createMemoryTokenStore({ userId: 1, accessToken: 'jwt-1' })}
    >
      <MockStoreProvider>
        <HomeScreen />
      </MockStoreProvider>
    </AuthSessionProvider>,
  );
  return api;
}

describe('ホーム', () => {
  it('利用設定の活動地域の、今日の天気予報と出典を出す', async () => {
    const api = await renderHome({ 'GET /weather/forecast': () => json(200, FORECAST) });
    expect(await screen.findByLabelText('今日の東京都の天気 晴れ 最高18度 最低9度')).toBeOnTheScreen();
    expect(screen.getByText('18°C / 9°C')).toBeOnTheScreen();
    expect(screen.getByLabelText('降水確率 10%')).toBeOnTheScreen();
    expect(screen.getByLabelText('風速 3.2 m/s')).toBeOnTheScreen();
    // 地域は送らず、利用設定の活動地域にする
    const [request] = api.sent('GET', '/weather/forecast');
    expect(new URL(request!.url).searchParams.get('date')).toBe(today());
    expect(new URL(request!.url).searchParams.has('region')).toBe(false);

    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await fireEvent.press(screen.getByRole('link', { name: '出典：Open-Meteo（ブラウザで開く）' }));
    expect(open).toHaveBeenCalledWith('https://open-meteo.com/');
  });

  it('値がない予報は「—」で出す', async () => {
    await renderHome({
      'GET /weather/forecast': () =>
        json(200, { region: 'tokyo', date: today(), weather_condition: null, high_celsius: null, low_celsius: null }),
    });
    expect(await screen.findByLabelText('今日の東京都の天気 天候不明 最高不明 最低不明')).toBeOnTheScreen();
    expect(screen.getByLabelText('湿度 不明')).toBeOnTheScreen();
  });

  it('活動地域が未設定なら、設定を案内する', async () => {
    await renderHome({ 'GET /weather/forecast': () => json(400, { message: 'region_not_set' }) });
    expect(await screen.findByText('活動地域が設定されていません')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '活動地域を設定する' }));
    expect(router.push).toHaveBeenCalledWith(SETUP_ROUTE);
  });

  it('読み込めなければ、再試行できる', async () => {
    let fail = true;
    const api = await renderHome({
      'GET /weather/forecast': () => (fail ? json(503, { message: 'service_unavailable' }) : json(200, FORECAST)),
    });
    await fireEvent.press(await screen.findByRole('button', { name: '再試行' }));
    expect(api.sent('GET', '/weather/forecast')).toHaveLength(2);
    fail = false;
    await fireEvent.press(await screen.findByRole('button', { name: '再試行' }));
    expect(await screen.findByText('18°C / 9°C')).toBeOnTheScreen();
  });
});
