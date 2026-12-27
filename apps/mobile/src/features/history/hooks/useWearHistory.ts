/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Feeling, Scene, WeatherCondition } from '@cloop/shared';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';

import { useMockStore } from '@/mocks/MockStore';

import { wearFeelings, wearScenes, type WearFeeling, type WearRecord, type WearScene } from '../types';
import { formatDate, parseDate, shiftMonth, today } from '../types/date';

/** 期間の絞り込み */
export const wearPeriods = ['すべて', '今月', '先月', '今年'] as const;
export type WearPeriod = (typeof wearPeriods)[number];

export type WearFilter = {
  period: WearPeriod;
  scene: WearScene | 'すべて';
  feeling: WearFeeling | 'すべて';
};

const defaultFilter: WearFilter = { period: 'すべて', scene: 'すべて', feeling: 'すべて' };

/**
 * 日付が期間の中かを判定します。
 *
 * @param date - 日付
 * @param period - 期間
 * @returns 期間の中なら true
 */
const inPeriod = (date: string, period: WearPeriod) => {
  if (period === 'すべて') return true;
  const current = parseDate(today());
  const target = parseDate(date);
  if (period === '今年') return target.year === current.year;
  const month = period === '今月' ? current : shiftMonth(current, -1);
  return target.year === month.year && target.month === month.month;
};

/**
 * 検索の対象にする文字（日付・アイテム・シーン・天気・評価・メモ）を作ります。
 *
 * @param record - 着用履歴
 * @returns 検索の対象の文字
 */
const searchableText = (record: WearRecord) =>
  [
    formatDate(record.date),
    record.date,
    ...record.items.flatMap((item) => [item.name, Category.label(item.category)]),
    record.scene && Scene.label(record.scene),
    record.weather && WeatherCondition.label(record.weather.condition),
    record.feeling && Feeling.label(record.feeling),
    record.satisfaction && `満足度${record.satisfaction}`,
    record.memo,
  ]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase('ja');

/**
 * 着用履歴一覧のロジック（検索・絞り込み・各画面への遷移）です。
 *
 * @returns 画面の状態と操作
 */
export function useWearHistory() {
  const { wearHistory } = useMockStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<WearFilter>(defaultFilter);
  const [filterOpen, setFilterOpen] = useState(false);

  const records = useMemo(() => {
    const keywords = query.trim().toLocaleLowerCase('ja').split(/\s+/).filter(Boolean);
    return wearHistory.filter((record) => {
      if (!inPeriod(record.date, filter.period)) return false;
      if (filter.scene !== 'すべて' && record.scene !== filter.scene) return false;
      if (filter.feeling !== 'すべて' && record.feeling !== filter.feeling) return false;
      const text = searchableText(record);
      return keywords.every((keyword) => text.includes(keyword));
    });
  }, [wearHistory, query, filter]);

  return {
    /** 着用履歴が 1 件も無い（検索・絞り込みの結果ではなく、記録が無い） */
    isEmpty: wearHistory.length === 0,
    records,
    query,
    setQuery,
    filter,
    filterOptions: {
      periods: wearPeriods,
      scenes: ['すべて', ...wearScenes] as const,
      feelings: ['すべて', ...wearFeelings] as const,
    },
    setFilter: <K extends keyof WearFilter>(key: K, value: WearFilter[K]) =>
      setFilter((current) => ({ ...current, [key]: value })),
    resetFilter: () => setFilter(defaultFilter),
    isFiltered: filter.period !== 'すべて' || filter.scene !== 'すべて' || filter.feeling !== 'すべて',
    filterOpen,
    openFilter: () => setFilterOpen(true),
    closeFilter: () => setFilterOpen(false),
    openRecord: (id: string) => router.push({ pathname: '/wear/[id]', params: { id } }),
    openCalendar: () => router.push('/wear/calendar'),
  };
}
