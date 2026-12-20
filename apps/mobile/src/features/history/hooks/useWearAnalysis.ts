import { router } from 'expo-router';
import { useMemo, useState } from 'react';

import { useMockStore } from '@/mocks/MockStore';

import { wearFeelings, wearScenes, weatherConditions, type WornItem } from '../types';
import { parseDate, seasonOf, seasons, today, type Season } from '../types/date';

export const analysisTabs = ['サマリー', 'アイテム', '傾向'] as const;
export type AnalysisTab = (typeof analysisTabs)[number];

/** 件数と割合（0〜1） */
export type Share<T extends string> = { label: T; count: number; ratio: number };

export type ItemRanking = { item: WornItem; days: number; ratio: number };

const shares = <T extends string>(labels: readonly T[], values: (T | undefined)[]): Share<T>[] => {
  const total = values.filter(Boolean).length;
  return labels.map((label) => {
    const count = values.filter((value) => value === label).length;
    return { label, count, ratio: total === 0 ? 0 : count / total };
  });
};

/**
 * 着用実績の分析のロジック。直近の着用履歴の年を対象に、モックの履歴から集計する。
 * バックエンド連携後は、集計済みの値を API から受け取る想定。
 */
export function useWearAnalysis() {
  const { wearHistory, items } = useMockStore();
  const [tab, setTab] = useState<AnalysisTab>('サマリー');

  const analysis = useMemo(() => {
    const year = parseDate(wearHistory[0]?.date ?? today()).year;
    const records = wearHistory.filter((record) => parseDate(record.date).year === year);
    const recordedDays = new Set(records.map((record) => record.date)).size;

    // アイテムごとの着用日数（同じ日に複数回着ても 1 日と数える）
    const worn = new Map<string, { item: WornItem; dates: Set<string> }>();
    records.forEach((record) =>
      record.items.forEach((item) => {
        const entry = worn.get(item.id) ?? { item, dates: new Set<string>() };
        entry.dates.add(record.date);
        worn.set(item.id, entry);
      }),
    );
    const ranking: ItemRanking[] = [...worn.values()]
      .map(({ item, dates }) => ({ item, days: dates.size, ratio: recordedDays === 0 ? 0 : dates.size / recordedDays }))
      .sort((a, b) => b.days - a.days);

    const closetIds = new Set(items.map((item) => item.id));
    const usedInCloset = ranking.filter(({ item }) => closetIds.has(item.id)).length;

    return {
      year,
      recordedDays,
      wornItemCount: ranking.length,
      /** クローゼット活用率：クローゼットのアイテムのうち、1 回以上着たものの割合 */
      utilization: items.length === 0 ? 0 : usedInCloset / items.length,
      ranking,
      /** 一度も着ていないクローゼットのアイテム */
      unworn: items.filter((item) => !worn.has(item.id)),
      seasons: shares<Season>(seasons, records.map((record) => seasonOf(record.date))),
      weathers: shares(weatherConditions, records.map((record) => record.weather?.condition)),
      feelings: shares(wearFeelings, records.map((record) => record.feeling)),
      scenes: shares(wearScenes, records.map((record) => record.scene)),
    };
  }, [wearHistory, items]);

  return {
    ...analysis,
    tabs: analysisTabs,
    tab,
    setTab,
    back: () => router.back(),
  };
}
