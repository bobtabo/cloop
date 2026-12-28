/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { weekdayOf } from '@cloop/shared';
import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import { useToday } from '@/shared/hooks/useToday';

import type { WearCalendarDay } from '../types';
import { daysInMonth, parseDate, shiftMonth, toDateString, type YearMonth } from '../types/date';

/** カレンダーの 1 日。 */
export type CalendarDay = {
  date: string;
  day: number;
  /** 表示中の月の日付か（前後の月の日付は薄く表示する） */
  inMonth: boolean;
  weekday: number;
  isToday: boolean;
  /** その日の着用履歴（記録した順） */
  records: WearCalendarDay['records'];
};

/** カレンダーの読み込みの状態。 */
export type WearCalendarState =
  { type: 'loading' } | { type: 'error'; error: ApiError } | { type: 'loaded'; days: WearCalendarDay[] };

/**
 * 月を、API に渡す YYYY-MM の形にします。
 *
 * @param month - 年月
 * @returns YYYY-MM
 */
const monthKey = ({ year, month }: YearMonth) => `${year}-${String(month).padStart(2, '0')}`;

/**
 * 着用履歴カレンダーのロジックです。
 * 今月から表示し、月ごとに着用履歴を読み込みます。
 *
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useWearCalendar() {
  const api = useApi();
  const today = useToday();
  const [month, setMonth] = useState<YearMonth>(() => {
    const { year, month: value } = parseDate(today);
    return { year, month: value };
  });
  const key = monthKey(month);
  // どの月の結果かを持ち、月を変えたあとは読み込み終わるまで前の月の結果を出さない
  const [loaded, setLoaded] = useState<{ key: string; state: WearCalendarState } | null>(null);
  const state: WearCalendarState = loaded && loaded.key === key ? loaded.state : { type: 'loading' };
  const generation = useRef({ current: 0 });

  /** 月の着用履歴を読み込み、最後に始めた読み込みの結果だけを使います。 */
  const load = useCallback(async () => {
    const loads = ++generation.current.current;
    let next: WearCalendarState;
    try {
      const response = await api.GET('/wear-records/calendar', { params: { query: { month: key } } });
      next = response.data
        ? { type: 'loaded', days: response.data.data }
        : { type: 'error', error: apiErrorOf(response) };
    } catch {
      next = { type: 'error', error: networkError() };
    }
    if (loads === generation.current.current) setLoaded({ key, state: next });
  }, [api, key]);

  useEffect(() => {
    void load();
  }, [load]);

  // 詳細で編集・削除して戻ったときに、読み込み直す（はじめは上の effect が読み込む）
  const focused = useRef(false);
  const loadQuietly = useRef(load);
  useEffect(() => {
    loadQuietly.current = load;
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      if (focused.current) void loadQuietly.current();
      focused.current = true;
    }, []),
  );

  const loadedDays = state.type === 'loaded' ? state.days : null;
  const weeks = useMemo(() => {
    const byDate = new Map<string, WearCalendarDay['records']>();
    loadedDays?.forEach((day) => byDate.set(day.date, day.records));

    /**
     * カレンダーの 1 日分を作ります。
     *
     * @param month - 年と月
     * @param day - 日
     * @param inMonth - 表示している月の日か
     * @returns カレンダーの 1 日分
     */
    const toDay = ({ year, month: value }: YearMonth, day: number, inMonth: boolean): CalendarDay => {
      const date = toDateString(year, value, day);
      return {
        date,
        day,
        inMonth,
        weekday: weekdayOf(date),
        isToday: date === today,
        // 前後の月の日付は、読み込んだ月ではないため出さない
        records: inMonth ? (byDate.get(date) ?? []) : [],
      };
    };

    // 日曜始まりで、前後の月の日付も含めて週ごとに並べる
    const first = toDateString(month.year, month.month, 1);
    const leading = weekdayOf(first);
    const previous = shiftMonth(month, -1);
    const next = shiftMonth(month, 1);
    const previousDays = daysInMonth(previous);
    const days: CalendarDay[] = [
      ...Array.from({ length: leading }, (_, index) => toDay(previous, previousDays - leading + index + 1, false)),
      ...Array.from({ length: daysInMonth(month) }, (_, index) => toDay(month, index + 1, true)),
    ];
    const trailing = (7 - (days.length % 7)) % 7;
    days.push(...Array.from({ length: trailing }, (_, index) => toDay(next, index + 1, false)));

    return Array.from({ length: days.length / 7 }, (_, index) => days.slice(index * 7, index * 7 + 7));
  }, [loadedDays, month, today]);

  return {
    month,
    state,
    weeks,
    /** 読み込み中にして、月の着用履歴を読み込み直します。 */
    reload: () => {
      setLoaded(null);
      void load();
    },
    /** 前の月を表示します。 */
    prevMonth: () => setMonth((current) => shiftMonth(current, -1)),
    /** 次の月を表示します。 */
    nextMonth: () => setMonth((current) => shiftMonth(current, 1)),
    /**
     * その日の着用履歴を開きます（同じ日に複数あれば、最後に記録したもの）。
     *
     * @param day - カレンダーの日
     */
    openDay: (day: CalendarDay) => {
      const record = day.records[day.records.length - 1];
      if (record) router.push({ pathname: '/wear/[id]', params: { id: String(record.id) } });
    },
    /** 前の画面に戻ります。 */
    back: () => router.back(),
  };
}
