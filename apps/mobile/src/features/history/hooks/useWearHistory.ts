/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Scene } from '@cloop/shared';

import { router } from 'expo-router';
import { useState } from 'react';

import type { PickedItem } from '@/features/closet';
import { useToday } from '@/shared/hooks/useToday';

import { MAX_WORN_ITEMS, wearScenes } from '../types';
import { NO_WEAR_FILTER, type WearFilter, type WearPeriod, wearPeriods } from '../types/wear-filter';
import { useWearHistoryPages } from './useWearHistoryPages';

export {
  NO_WEAR_FILTER,
  periodRange,
  WEAR_PAGE_SIZE,
  type WearFilter,
  type WearHistoryState,
  type WearPeriod,
  wearPeriods,
} from '../types/wear-filter';

/**
 * 着用履歴一覧のロジックです。
 * 期間・着用シーン・アイテムで絞り込んで新しい順に読み込み、続きはカーソルで読み込みます。
 *
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useWearHistory() {
  const today = useToday();
  const [filter, setFilterState] = useState<WearFilter>(NO_WEAR_FILTER);
  const pages = useWearHistoryPages(filter, today);
  const [dialog, setDialog] = useState<'filter' | 'items' | null>(null);

  /**
   * 絞り込みを変え、前の条件の読み込みの結果を使わないようにします。
   *
   * @param next - 新しい絞り込み
   */
  const setFilter = (next: WearFilter) => {
    pages.invalidate();
    setFilterState(next);
  };

  const isFiltered = filter.period !== 'すべて' || filter.scenes.length > 0 || filter.items.length > 0;

  return {
    state: pages.state,
    /** 着用履歴が 1 件も無い（絞り込みの結果ではなく、記録が無い） */
    isEmpty: pages.state.type === 'loaded' && pages.state.records.length === 0 && !isFiltered,
    loadingMore: pages.loadingMore,
    moreError: pages.moreError,
    loadMore: pages.loadMore,
    reload: pages.reload,
    filter,
    periods: wearPeriods,
    scenes: wearScenes,
    maxItems: MAX_WORN_ITEMS,
    /**
     * 絞り込みの期間を変えます。
     *
     * @param period - 期間
     */
    setPeriod: (period: WearPeriod) => {
      if (period !== filter.period) setFilter({ ...filter, period });
    },
    /**
     * 着用シーンの絞り込みを、選ぶ・外すを切り替えます。
     *
     * @param scene - 着用シーン
     */
    toggleScene: (scene: Scene) =>
      setFilter({
        ...filter,
        scenes: filter.scenes.includes(scene)
          ? filter.scenes.filter((value) => value !== scene)
          : [...filter.scenes, scene],
      }),
    /**
     * アイテムの絞り込みを、選ぶ・外すを切り替えます。
     *
     * @param item - アイテム
     */
    toggleItem: (item: PickedItem) =>
      setFilter({
        ...filter,
        items: filter.items.some((value) => value.id === item.id)
          ? filter.items.filter((value) => value.id !== item.id)
          : [...filter.items, item],
      }),
    /** 絞り込みをやめます。 */
    resetFilter: () => {
      if (isFiltered) setFilter(NO_WEAR_FILTER);
    },
    isFiltered,
    dialog,
    /** 絞り込みのダイアログを開きます。 */
    openFilter: () => setDialog('filter'),
    /** 絞り込みのアイテムを選ぶ（閉じたら絞り込みに戻る） */
    openItemPicker: () => setDialog('items'),
    /** 絞り込みのアイテムを選ぶダイアログを閉じ、絞り込みに戻ります。 */
    closeItemPicker: () => setDialog('filter'),
    /** 開いているダイアログを閉じます。 */
    closeDialog: () => setDialog(null),
    /**
     * 着用履歴の詳細を開きます。
     *
     * @param id - 着用履歴の ID
     */
    openRecord: (id: number) => router.push({ pathname: '/wear/[id]', params: { id: String(id) } }),
    /** 着用履歴のカレンダーを開きます。 */
    openCalendar: () => router.push('/wear/calendar'),
    /** 着用履歴の登録を開きます。 */
    openNew: () => router.push('/wear/new'),
  };
}

/** 着用履歴一覧の画面のロジックの戻り値。 */
export type WearHistory = ReturnType<typeof useWearHistory>;
