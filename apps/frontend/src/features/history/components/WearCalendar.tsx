/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { describeApiError } from '@cloop/api';
import { formatJapaneseDate } from '@cloop/shared';
import Link from 'next/link';
import { useState } from 'react';

import { ErrorState, IconButton, ItemThumb, Spinner } from '@/shared/components';
import { useToday } from '@/shared/hooks/useToday';
import { cx } from '@/shared/lib/cx';

import { useWearCalendar } from '../hooks/useWearCalendar';

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

/**
 * 月（YYYY-MM）に月数を足します。
 *
 * @param month - 月
 * @param delta - 足す月数
 * @returns 足した月
 */
const shiftMonth = (month: string, delta: number) => {
  const [year, value] = month.split('-').map(Number) as [number, number];
  const index = year * 12 + (value - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
};

/**
 * 着用履歴のカレンダーのコンポーネントです。
 * 月ごとに、着用した日に代表画像を出し、日を選ぶとその日の履歴を出します（#41）。
 *
 * @returns 描画する要素
 */
export function WearCalendar() {
  const today = useToday();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState<string | null>(null);
  const calendar = useWearCalendar(month);
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  // 月の 1 日の曜日と日数（日付だけを扱うため UTC で計算する）
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const days = calendar.state.type === 'loaded' ? calendar.state.days : [];
  /**
   * 日付の着用履歴を返します。
   *
   * @param date - 日付
   * @returns その日の着用履歴（なければ undefined）
   */
  const dayOf = (date: string) => days.find((day) => day.date === date);
  const selectedDay = selected ? dayOf(selected) : undefined;

  /**
   * 表示する月を変え、選んでいる日を外します。
   *
   * @param delta - 足す月数
   */
  const move = (delta: number) => {
    setMonth(shiftMonth(month, delta));
    setSelected(null);
  };

  return (
    <section aria-label="着用履歴のカレンダー" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <IconButton icon="back" label="前の月" onClick={() => move(-1)} />
        <h2 className="text-lg font-extrabold" aria-live="polite">
          {year}年{monthNumber}月
        </h2>
        <IconButton icon="right" label="次の月" disabled={month >= today.slice(0, 7)} onClick={() => move(1)} />
      </div>
      {calendar.state.type === 'error' && (
        <ErrorState message={describeApiError(calendar.state.error).message} onRetry={calendar.reload} />
      )}
      {calendar.state.type === 'loading' && <Spinner label="カレンダーを読み込み中" />}
      {calendar.state.type === 'loaded' && (
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((weekday, index) => (
            <span
              key={weekday}
              aria-hidden="true"
              className={cx('text-xs font-bold', index === 0 && 'text-sunday', index === 6 && 'text-saturday')}
            >
              {weekday}
            </span>
          ))}
          {Array.from({ length: firstWeekday }, (_, index) => (
            <span key={`blank-${index}`} aria-hidden="true" />
          ))}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const date = `${month}-${String(index + 1).padStart(2, '0')}`;
            const day = dayOf(date);
            const firstItem = day?.records[0]?.items[0];
            const label = `${date === today ? '今日、' : ''}${monthNumber}月${index + 1}日${day ? `、${day.records.length} 件の記録` : '、記録なし'}`;
            return (
              <button
                key={date}
                type="button"
                aria-label={label}
                aria-pressed={selected === date}
                disabled={!day}
                onClick={() => setSelected(date)}
                className={cx(
                  'flex aspect-square flex-col items-center justify-start gap-0.5 rounded-md border p-0.5 text-xs',
                  date === today ? 'border-primary font-extrabold' : 'border-transparent',
                  selected === date && 'bg-primary-soft',
                  day ? 'bg-surface' : 'text-text-muted',
                )}
              >
                {index + 1}
                {firstItem && <ItemThumb imageUrl={firstItem.image_url} className="size-7" />}
              </button>
            );
          })}
        </div>
      )}
      {selectedDay && (
        <section
          aria-label={`${formatJapaneseDate(selectedDay.date, { weekday: true })}の着用履歴`}
          className="flex flex-col gap-2"
        >
          <h3 className="font-extrabold">{formatJapaneseDate(selectedDay.date, { weekday: true })}</h3>
          {selectedDay.records.map((record) => (
            <Link
              key={record.id}
              href={`/history/record?id=${record.id}`}
              className="flex items-center gap-2 rounded-lg border border-border-soft bg-surface p-2 shadow-card"
            >
              {record.items.slice(0, 4).map((item) => (
                <ItemThumb key={item.item_id} imageUrl={item.image_url} className="size-12" />
              ))}
              <span className="text-sm font-bold">{record.items.map((item) => item.item_name).join('、')}</span>
            </Link>
          ))}
        </section>
      )}
    </section>
  );
}
