/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import { NO_WEAR_FILTER, type WearFilter, type WearRecord } from '../types';

/** 絞り込みを変えてから読み込み直すまでの待ち時間（ミリ秒）。 */
export const WEAR_FILTER_DELAY_MS = 250;

/** 一度に読み込む件数。 */
export const WEAR_PAGE_SIZE = 20;

/** 着用履歴の一覧の状態。 */
export type WearRecordsState =
  | { type: 'loading' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; records: WearRecord[]; nextCursor: string | null };

/**
 * 2 つの絞り込みの条件が同じかを返します。
 *
 * @param a - 比べる条件
 * @param b - 比べる条件
 * @returns 同じなら true
 */
function sameFilter(a: WearFilter, b: WearFilter): boolean {
  return (
    a.from === b.from &&
    a.to === b.to &&
    a.scenes.join() === b.scenes.join() &&
    a.items.map((item) => item.id).join() === b.items.map((item) => item.id).join()
  );
}

/**
 * 着用履歴の一覧を、絞り込み（期間・シーン・アイテム）で、着用日の新しい順に読み込みます。
 * 続きはカーソルで読み込みます。
 *
 * @returns 状態と操作
 */
export function useWearRecords() {
  const api = useApi();
  const [filter, setFilterState] = useState<WearFilter>(NO_WEAR_FILTER);
  const [state, setState] = useState<WearRecordsState>({ type: 'loading' });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<ApiError | null>(null);
  // 読み込みが重なったら、最後に始めた読み込みの結果だけを使う
  const generation = useRef({ current: 0 });

  const fetchPage = useCallback(
    async (cursor: string | null) => {
      try {
        const response = await api.GET('/wear-records', {
          params: {
            query: {
              ...(filter.from ? { worn_on_from: filter.from } : {}),
              ...(filter.to ? { worn_on_to: filter.to } : {}),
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
    [api, filter],
  );

  /** 最初のページから読み込み直し、最後に始めた読み込みの結果だけを使います。 */
  const loadFirst = useCallback(async () => {
    const current = ++generation.current.current;
    setState({ type: 'loading' });
    setMoreError(null);
    const page = await fetchPage(null);
    if (current !== generation.current.current) return;
    setState(
      page.ok
        ? { type: 'loaded', records: page.records, nextCursor: page.nextCursor }
        : { type: 'error', error: page.error },
    );
  }, [fetchPage]);

  useEffect(() => {
    const loads = generation.current;
    const timer = setTimeout(() => void loadFirst(), WEAR_FILTER_DELAY_MS);
    return () => {
      clearTimeout(timer);
      loads.current++;
    };
  }, [loadFirst]);

  /**
   * 次のページを読み込みます。
   * 絞り込みを変えたあとに届いた結果は使いません。
   */
  const loadMore = useCallback(() => {
    if (state.type !== 'loaded' || !state.nextCursor || loadingMore) return;
    const current = generation.current.current;
    const cursor = state.nextCursor;
    setLoadingMore(true);
    setMoreError(null);
    void fetchPage(cursor).then((page) => {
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

  // 絞り込みを変えたら、読み込むまでのあいだも前の条件の続きを読み込まない
  const setFilter = useCallback(
    (next: WearFilter) => {
      // 条件が変わっていなければ読み込み直さないため、続きの読み込みもそのまま残す
      if (sameFilter(next, filter)) return;
      generation.current.current++;
      setFilterState(next);
      setLoadingMore(false);
      setMoreError(null);
      setState((previous) => (previous.type === 'loaded' ? { ...previous, nextCursor: null } : previous));
    },
    [filter],
  );

  return { filter, setFilter, state, loadingMore, moreError, loadMore, reload: () => void loadFirst() };
}
