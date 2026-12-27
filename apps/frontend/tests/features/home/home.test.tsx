/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { today } from '@cloop/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/shared/components';

import { AuthProvider } from '../../../src/features/auth/hooks/AuthProvider';
import { HomeScreen } from '../../../src/features/home/components/HomeScreen';
import { BASE, fakeFetch, type Handler, json } from '../../helpers/api';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => '/home' }));

function renderHome(forecast: Handler) {
  const { fetch, requests } = fakeFetch({
    'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }),
    'GET /weather/forecast': forecast,
  });
  render(
    <AuthProvider baseUrl={BASE} fetch={fetch}>
      <ToastProvider>
        <HomeScreen />
      </ToastProvider>
    </AuthProvider>,
  );
  return { requests };
}

describe('ホーム', () => {
  it('今日の天気予報を出典とともに出し、提案へ進める', async () => {
    const { requests } = renderHome(() =>
      json(200, {
        region: 'tokyo',
        date: today(),
        weather_condition: 'rainy',
        high_celsius: 12.6,
        low_celsius: 4.4,
        precipitation_probability: 80,
        humidity_percent: 70,
        wind_speed_mps: 2.5,
      }),
    );
    expect(await screen.findByText('雨')).toBeInTheDocument();
    expect(screen.getByText('13℃')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open-Meteo' })).toHaveAttribute('href', 'https://open-meteo.com/');
    expect(screen.getByRole('link', { name: 'コーディネートを提案' })).toHaveAttribute('href', '/suggest');
    const url = new URL(requests.find((request) => request.url.includes('/weather/forecast'))!.url);
    expect(url.searchParams.get('date')).toBe(today());
    expect(url.searchParams.has('region')).toBe(false);
  });

  it('活動地域が未設定なら、マイページでの設定を案内する', async () => {
    renderHome(() => json(400, { message: 'region_not_set' }));
    expect(await screen.findByText('活動地域が設定されていません')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'マイページで活動地域を設定する' })).toHaveAttribute('href', '/mypage');
  });

  it('天気予報を取得できなければ、再試行できる', async () => {
    let calls = 0;
    renderHome(() =>
      ++calls === 1
        ? json(503, { message: 'service_unavailable' })
        : json(200, { region: 'tokyo', date: today(), weather_condition: 'sunny', high_celsius: 20, low_celsius: 10 }),
    );
    const retry = await screen.findByRole('button', { name: /再試行|もう一度/ });
    retry.click();
    expect(await screen.findByText('晴れ')).toBeInTheDocument();
  });
});
