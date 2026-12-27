/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { useMockStore } from '@/mocks/MockStore';

import type { WearRecord } from '../types';
import { daysInMonth, parseDate, shiftMonth, toDateString, today, weekdayOf, type YearMonth } from '../types/date';

export type CalendarDay = {
  date: string;
  day: number;
  /** 表示中の月の日付か（前後の月の日付は薄く表示する） */
  inMonth: boolean;
  weekday: number;
  isToday: boolean;
  records: WearRecord[];
};

/**
 * 着用履歴カレンダーのロジックです。最初は、直近の着用履歴の月を表示します。
 *
 * @returns 画面の状態と操作
 */
export function useWearCalendar() {
  const { wearHistory } = useMockStore();
  const [month, setMonth] = useState<YearMonth>(() => {
    const { year, month: value } = parseDate(wearHistory[0]?.date ?? today());
    return { year, month: value };
  });

  // 今日の枠は、画面が表示されるたびに日付を取り直す（日付をまたいで開いたままの場合に備える）
  const [currentDate, setCurrentDate] = useState(today);
  useFocusEffect(useCallback(() => setCurrentDate(today()), []));

  const weeks = useMemo(() => {
    const byDate = new Map<string, WearRecord[]>();
    wearHistory.forEach((record) => byDate.set(record.date, [...(byDate.get(record.date) ?? []), record]));

    const toDay = ({ year, month: value }: YearMonth, day: number, inMonth: boolean): CalendarDay => {
      const date = toDateString(year, value, day);
      return {
        date,
        day,
        inMonth,
        weekday: weekdayOf(date),
        isToday: date === currentDate,
        records: byDate.get(date) ?? [],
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
  }, [wearHistory, month, currentDate]);

  return {
    month,
    weeks,
    prevMonth: () => setMonth((current) => shiftMonth(current, -1)),
    nextMonth: () => setMonth((current) => shiftMonth(current, 1)),
    /** その日の着用履歴を開く（同じ日に複数あれば、最初に記録したもの） */
    openDay: (day: CalendarDay) => {
      const record = day.records[day.records.length - 1];
      if (record) router.push({ pathname: '/wear/[id]', params: { id: record.id } });
    },
    back: () => router.back(),
  };
}
