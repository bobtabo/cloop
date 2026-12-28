/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import type { WearRecord } from '../types';
import { periodRange, WEAR_PAGE_SIZE, type WearFilter, type WearHistoryState } from '../types/wear-filter';

/** 1 ページの読み込みの結果 */
type PageResult = { ok: true; records: WearRecord[]; nextCursor: string | null } | { ok: false; error: ApiError };

/**
 * 絞り込みの条件に合う着用履歴を、新しい順に 1 ページ読み込みます。
 *
 * @param api - API のクライアント
 * @param filter - 絞り込みの条件
 * @param today - 今日の日付
 * @param cursor - 続きを読み込むカーソル（はじめからなら null）
 * @returns 読み込んだ着用履歴と次のカーソル、または失敗
 */
async function fetchWearPage(
  api: ReturnType<typeof useApi>,
  filter: WearFilter,
  today: string,
  cursor: string | null,
): Promise<PageResult> {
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
    if (!response.data) return { ok: false, error: apiErrorOf(response) };
    return { ok: true, records: response.data.items, nextCursor: response.data.next_cursor };
  } catch {
    return { ok: false, error: networkError() };
  }
}

/**
 * 絞り込みの条件に合う着用履歴の一覧を、はじめから・続きをカーソルで読み込みます。
 * 読み込みが重なったら、最後に始めた読み込みの結果だけを使います。
 * ほかの画面から戻ったときは、読み込み中の表示を出さずに読み込み直します。
 *
 * @param filter - 絞り込みの条件
 * @param today - 今日の日付
 * @returns 一覧の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useWearHistoryPages(filter: WearFilter, today: string) {
  const api = useApi();
  const [state, setState] = useState<WearHistoryState>({ type: 'loading' });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<ApiError | null>(null);
  const generation = useRef({ current: 0 });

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
      const page = await fetchWearPage(api, filter, today, null);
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
    [api, filter, today],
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

  /**
   * 次のページを読み込みます。
   * 絞り込みを変えたあとに届いた結果は使いません。
   */
  const loadMore = useCallback(() => {
    if (state.type !== 'loaded' || !state.nextCursor || loadingMore) return;
    const current = generation.current.current;
    setLoadingMore(true);
    setMoreError(null);
    void fetchWearPage(api, filter, today, state.nextCursor).then((page) => {
      // 絞り込みを変えたあとに届いた結果は使わない
      if (current !== generation.current.current) return;
      setLoadingMore(false);
      if (!page.ok) return setMoreError(page.error);
      setState((previous) =>
        previous.type === 'loaded'
          ? { type: 'loaded', records: [...previous.records, ...page.records], nextCursor: page.nextCursor }
          : previous,
      );
    });
  }, [api, filter, today, state, loadingMore]);

  return {
    state,
    loadingMore,
    moreError,
    loadMore,
    /** 最初のページから読み込み直します。 */
    reload: () => void loadFirst(),
    /** 絞り込みを変えたときに、読み込むまでのあいだも前の条件の続きを読み込まないようにします（前のカーソルは使えないため）。 */
    invalidate: () => {
      generation.current.current++;
      setLoadingMore(false);
      setMoreError(null);
      setState((previous) => (previous.type === 'loaded' ? { ...previous, nextCursor: null } : previous));
    },
  };
}
