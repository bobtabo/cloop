/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Region } from '@cloop/shared';

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import type { WeatherForecast } from '../types';

/** 天気予報の読み込みの状態。 */
export type WeatherState =
  | { type: 'loading' }
  /** 活動地域が設定されていない */
  | { type: 'regionNotSet' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; forecast: WeatherForecast };

/**
 * 天気予報を読み込みます。
 * 地域を省略すると、利用設定の活動地域の予報にします。
 *
 * @param date - 日付（今日・明日）
 * @param region - 活動地域（null なら利用設定の活動地域）
 * @returns 読み込みの状態と、読み込み直す操作（refresh は読み込み中の表示を出さずに読み込み直す）
 * @author satoshi.nagashiba@gmail.com
 */
export function useWeather(
  date: string,
  region: Region | null,
): { state: WeatherState; reload: () => void; refresh: () => void } {
  const api = useApi();
  // どの地域・日付の結果かを持ち、変わったあとは読み込み終わるまで前の結果を出さない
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

  /** 天気予報を読み込み直します（読み込み中の表示にはしません）。 */
  const refresh = useCallback(() => void load(), [load]);

  return {
    state,
    /** 読み込み中にして、天気予報を読み込み直します。 */
    reload: () => {
      setLoaded(null);
      void load();
    },
    refresh,
  };
}
