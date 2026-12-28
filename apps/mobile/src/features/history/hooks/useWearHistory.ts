/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { addDays } from '@cloop/shared';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import type { PickedItem } from '@/features/closet';
import { useToday } from '@/shared/hooks/useToday';

import { MAX_WORN_ITEMS, type WearRecord, type WearScene, wearScenes } from '../types';
import { parseDate, shiftMonth, toDateString } from '../types/date';

/** 一度に読み込む着用履歴の数。 */
export const WEAR_PAGE_SIZE = 30;

/** 期間の絞り込み。 */
export const wearPeriods = ['すべて', '今月', '先月', '今年'] as const;
export type WearPeriod = (typeof wearPeriods)[number];

/** 着用履歴の絞り込みの条件。 */
export type WearFilter = {
  period: WearPeriod;
  /** 着用シーン（選んだもののいずれか、空なら指定しない） */
  scenes: readonly WearScene[];
  /** 着用したアイテム（選んだもののいずれかを着用した履歴、空なら指定しない） */
  items: readonly PickedItem[];
};

/** 絞り込まない条件。 */
export const NO_WEAR_FILTER: WearFilter = { period: 'すべて', scenes: [], items: [] };

/** 一覧の読み込みの状態。 */
export type WearHistoryState =
  | { type: 'loading' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; records: WearRecord[]; nextCursor: string | null };

/**
 * 期間を、着用日の From・To にします。
 *
 * @param period - 期間
 * @param today - 今日の日付
 * @returns 着用日の From・To（指定しないなら空）
 */
export function periodRange(period: WearPeriod, today: string): { from?: string; to?: string } {
  if (period === 'すべて') return {};
  const current = parseDate(today);
  if (period === '今年') return { from: toDateString(current.year, 1, 1), to: toDateString(current.year, 12, 31) };
  const month = period === '今月' ? current : shiftMonth(current, -1);
  const next = shiftMonth(month, 1);
  return {
    from: toDateString(month.year, month.month, 1),
    to: addDays(toDateString(next.year, next.month, 1), -1),
  };
}

/**
 * 着用履歴一覧のロジックです。
 * 期間・着用シーン・アイテムで絞り込んで新しい順に読み込み、続きはカーソルで読み込みます。
 *
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useWearHistory() {
  const api = useApi();
  const today = useToday();
  const [filter, setFilterState] = useState<WearFilter>(NO_WEAR_FILTER);
  const [state, setState] = useState<WearHistoryState>({ type: 'loading' });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<ApiError | null>(null);
  const [dialog, setDialog] = useState<'filter' | 'items' | null>(null);
  // 読み込みが重なったら、最後に始めた読み込みの結果だけを使う
  const generation = useRef({ current: 0 });

  // 絞り込みを変えたら、読み込むまでのあいだも前の条件の続きを読み込まない（前のカーソルは使えないため）
  const setFilter = useCallback((next: WearFilter) => {
    generation.current.current++;
    setFilterState(next);
    setLoadingMore(false);
    setMoreError(null);
    setState((previous) => (previous.type === 'loaded' ? { ...previous, nextCursor: null } : previous));
  }, []);

  const fetchPage = useCallback(
    async (cursor: string | null) => {
      try {
        const range = periodRange(filter.period, today);
        const response = await api.GET('/wear-records', {
          params: {
            query: {
              ...(range.from ? { worn_on_from: range.from } : {}),
              ...(range.to ? { worn_on_to: range.to } : {}),
              ...(filter.scenes.length > 0 ? { scenes: [...filter.scenes] } : {}),
              ...(filter.items.length > 0 ? { item_ids: filter.items.map((item) => item.id) } : {}),
              sort: 'worn_on',
              sort_type: 'desc',
              ...(cursor ? { cursor } : {}),
              limit: WEAR_PAGE_SIZE,
            },
          },
        });
        if (!response.data) return { ok: false as const, error: apiErrorOf(response) };
        return { ok: true as const, records: response.data.items, nextCursor: response.data.next_cursor };
      } catch {
        return { ok: false as const, error: networkError() };
      }
    },
    [api, filter, today],
  );

  /**
   * はじめから読み込み直します。
   * quiet なら読み込み中の表示を出さず、届いた一覧で置き換えます（ほかの画面から戻ったとき）。
   * quiet で読み込めなければ、表示中の一覧とそのカーソル（previousCursor）に戻し、エラーを出します。
   */
  const loadFirst = useCallback(
    async (quiet = false, previousCursor: string | null = null) => {
      const current = ++generation.current.current;
      setState((previous) =>
        !quiet ? { type: 'loading' } : previous.type === 'loaded' ? { ...previous, nextCursor: null } : previous,
      );
      setLoadingMore(false);
      setMoreError(null);
      const page = await fetchPage(null);
      if (current !== generation.current.current) return;
      if (quiet && !page.ok) {
        setState((previous) =>
          previous.type === 'loaded'
            ? { ...previous, nextCursor: previousCursor }
            : { type: 'error', error: page.error },
        );
        setMoreError(page.error);
        return;
      }
      setState(
        page.ok
          ? { type: 'loaded', records: page.records, nextCursor: page.nextCursor }
          : { type: 'error', error: page.error },
      );
    },
    [fetchPage],
  );

  useEffect(() => {
    const loads = generation.current;
    // 描画を終えてから読み込む（絞り込みを続けて変えたときは、最後の条件だけを読み込む）
    const timer = setTimeout(() => void loadFirst(), 0);
    return () => {
      clearTimeout(timer);
      loads.current++;
    };
  }, [loadFirst]);

  // 詳細で編集・削除して戻ったとき・提案から登録して開いたときに、一覧を読み込み直す（はじめは上の effect が読み込む）
  const focused = useRef(false);
  const loadQuietly = useRef(loadFirst);
  const cursor = useRef<string | null>(null);
  useEffect(() => {
    loadQuietly.current = loadFirst;
    cursor.current = state.type === 'loaded' ? state.nextCursor : null;
  }, [loadFirst, state]);
  useFocusEffect(
    useCallback(() => {
      if (focused.current) void loadQuietly.current(true, cursor.current);
      focused.current = true;
    }, []),
  );

  const loadMore = useCallback(() => {
    if (state.type !== 'loaded' || !state.nextCursor || loadingMore) return;
    const current = generation.current.current;
    const next = state.nextCursor;
    setLoadingMore(true);
    setMoreError(null);
    void fetchPage(next).then((page) => {
      // 絞り込みを変えたあとに届いた結果は使わない
      if (current !== generation.current.current) return;
      setLoadingMore(false);
      if (!page.ok) {
        setMoreError(page.error);
        return;
      }
      setState((previous) =>
        previous.type === 'loaded'
          ? { type: 'loaded', records: [...previous.records, ...page.records], nextCursor: page.nextCursor }
          : previous,
      );
    });
  }, [state, loadingMore, fetchPage]);

  const isFiltered = filter.period !== 'すべて' || filter.scenes.length > 0 || filter.items.length > 0;

  return {
    state,
    /** 着用履歴が 1 件も無い（絞り込みの結果ではなく、記録が無い） */
    isEmpty: state.type === 'loaded' && state.records.length === 0 && !isFiltered,
    loadingMore,
    moreError,
    loadMore,
    reload: () => void loadFirst(),
    filter,
    periods: wearPeriods,
    scenes: wearScenes,
    maxItems: MAX_WORN_ITEMS,
    setPeriod: (period: WearPeriod) => {
      if (period !== filter.period) setFilter({ ...filter, period });
    },
    toggleScene: (scene: WearScene) =>
      setFilter({
        ...filter,
        scenes: filter.scenes.includes(scene)
          ? filter.scenes.filter((value) => value !== scene)
          : [...filter.scenes, scene],
      }),
    toggleItem: (item: PickedItem) =>
      setFilter({
        ...filter,
        items: filter.items.some((value) => value.id === item.id)
          ? filter.items.filter((value) => value.id !== item.id)
          : [...filter.items, item],
      }),
    resetFilter: () => {
      if (isFiltered) setFilter(NO_WEAR_FILTER);
    },
    isFiltered,
    dialog,
    openFilter: () => setDialog('filter'),
    /** 絞り込みのアイテムを選ぶ（閉じたら絞り込みに戻る） */
    openItemPicker: () => setDialog('items'),
    closeItemPicker: () => setDialog('filter'),
    closeDialog: () => setDialog(null),
    openRecord: (id: number) => router.push({ pathname: '/wear/[id]', params: { id: String(id) } }),
    openCalendar: () => router.push('/wear/calendar'),
    openNew: () => router.push('/wear/new'),
  };
}

/** 着用履歴一覧の画面のロジックの戻り値。 */
export type WearHistory = ReturnType<typeof useWearHistory>;
