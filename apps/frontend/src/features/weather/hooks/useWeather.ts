/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { Region } from '@cloop/shared';

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import type { WeatherForecast } from '../types';

/**
 * 天気予報の状態。
 * regionNotSet は、活動地域が指定も利用設定もないこと。
 */
export type WeatherState =
  | { type: 'loading' }
  | { type: 'regionNotSet' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; forecast: WeatherForecast };

/**
 * 活動地域・日付の天気予報を読み込みます（出典は Open-Meteo）。
 * 地域や日付が変わったら読み込み直し、古い結果は捨てます。
 *
 * @param date - 日付（今日・明日）
 * @param region - 活動地域（null なら利用設定の活動地域）
 * @returns 状態と、読み込み直す操作
 */
export function useWeather(date: string, region: Region | null): { state: WeatherState; reload: () => void } {
  const api = useApi();
  // どの地域・日付の結果かを持ち、選び直したあとは読み込み終わるまで前の結果を出さない
  const [loaded, setLoaded] = useState<{ key: string; state: WeatherState } | null>(null);
  const key = `${date}|${region ?? ''}`;
  const state: WeatherState = loaded && loaded.key === key ? loaded.state : { type: 'loading' };
  const generation = useRef({ current: 0 });

  /** 天気予報を読み込み、最後に始めた読み込みの結果だけを使います。 */
  const load = useCallback(async () => {
    const loads = ++generation.current.current;
    let next: WeatherState;
    try {
      const response = await api.GET('/weather/forecast', {
        params: { query: { date, ...(region ? { region } : {}) } },
      });
      if (response.data) next = { type: 'loaded', forecast: response.data };
      else {
        const error = apiErrorOf(response);
        next = error.message === 'region_not_set' ? { type: 'regionNotSet' } : { type: 'error', error };
      }
    } catch {
      next = { type: 'error', error: networkError() };
    }
    if (loads === generation.current.current) setLoaded({ key: `${date}|${region ?? ''}`, state: next });
  }, [api, date, region]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    state,
    /** 読み込み中にして、天気予報を読み込み直します。 */
    reload: () => {
      setLoaded(null);
      void load();
    },
  };
}
