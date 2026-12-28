/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import type { WearCalendarDay } from '../types';

/** カレンダーの状態。 */
export type WearCalendarState =
  { type: 'loading' } | { type: 'error'; error: ApiError } | { type: 'loaded'; days: WearCalendarDay[] };

/**
 * 指定した月の着用履歴を、日ごとにまとめて読み込みます。
 * 月を変えたら読み込み直し、古い結果は捨てます。
 *
 * @param month - 対象の月（YYYY-MM）
 * @returns 状態と、読み込み直す操作
 */
export function useWearCalendar(month: string) {
  const api = useApi();
  // どの月の結果かを持ち、月を変えたあとは読み込み終わるまで前の月の結果を出さない
  const [loaded, setLoaded] = useState<{ month: string; state: WearCalendarState } | null>(null);
  const generation = useRef({ current: 0 });

  /** 月の着用履歴を読み込み、最後に始めた読み込みの結果だけを使います。 */
  const load = useCallback(async () => {
    const loads = ++generation.current.current;
    let next: WearCalendarState;
    try {
      const response = await api.GET('/wear-records/calendar', { params: { query: { month } } });
      next = response.data
        ? { type: 'loaded', days: response.data.data }
        : { type: 'error', error: apiErrorOf(response) };
    } catch {
      next = { type: 'error', error: networkError() };
    }
    if (loads === generation.current.current) setLoaded({ month, state: next });
  }, [api, month]);

  useEffect(() => {
    void load();
  }, [load]);

  const state: WearCalendarState = loaded && loaded.month === month ? loaded.state : { type: 'loading' };
  return {
    state,
    /** 読み込み中にして、月の着用履歴を読み込み直します。 */
    reload: () => {
      setLoaded(null);
      void load();
    },
  };
}
