/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import { type ClosetFilter, type ItemSummary, NO_FILTER } from '../types';

/** 絞り込みを変えてから読み込むまでの時間（キーワードを打っているあいだは読み込まない）。 */
export const FILTER_DELAY_MS = 250;

/** 1 回に読み込む件数。 */
export const CLOSET_PAGE_SIZE = 30;

/** 一覧の読み込みの状態。 */
export type ClosetState =
  | { type: 'loading' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; items: ItemSummary[]; nextCursor: string | null };

/** クローゼットの状態と操作。 */
export type Closet = {
  filter: ClosetFilter;
  setFilter: (filter: ClosetFilter) => void;
  state: ClosetState;
  /** 続きを読み込んでいる途中か。 */
  loadingMore: boolean;
  /** 続きを読み込めなかったときのエラー。 */
  moreError: ApiError | null;
  loadMore: () => void;
  reload: () => void;
};

/**
 * クローゼットのアイテムを、絞り込み（キーワード・カテゴリー・お気に入り）で読み込みます。
 * 続きはカーソルで読み込みます。
 *
 * @returns 状態と操作
 */
export function useCloset(): Closet {
  const api = useApi();
  const [filter, setFilterState] = useState<ClosetFilter>(NO_FILTER);
  const [state, setState] = useState<ClosetState>({ type: 'loading' });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<ApiError | null>(null);
  // 読み込みが重なったら（絞り込みを続けて変えたときなど）、最後に始めた読み込みの結果だけを使う
  const generation = useRef({ current: 0 });

  const fetchPage = useCallback(
    async (cursor: string | null) => {
      const keyword = filter.keyword.trim();
      try {
        const response = await api.GET('/items', {
          params: {
            query: {
              ...(keyword ? { keyword } : {}),
              ...(filter.categories.length > 0 ? { categories: [...filter.categories] } : {}),
              ...(filter.favoriteOnly ? { is_favorite: true } : {}),
              ...(cursor ? { cursor } : {}),
              limit: CLOSET_PAGE_SIZE,
            },
          },
        });
        if (!response.data) return { ok: false as const, error: apiErrorOf(response) };
        return { ok: true as const, items: response.data.items, nextCursor: response.data.next_cursor };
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
        ? { type: 'loaded', items: page.items, nextCursor: page.nextCursor }
        : { type: 'error', error: page.error },
    );
  }, [fetchPage]);

  useEffect(() => {
    const loads = generation.current;
    // 絞り込みを変えたら、少し待ってから、はじめから読み込み直す
    const timer = setTimeout(() => void loadFirst(), FILTER_DELAY_MS);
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
      // 絞り込みを変えたあとに届いた結果は使わない（読み込み中の表示も、新しい条件のものに任せる）
      if (current !== generation.current.current) return;
      setLoadingMore(false);
      if (!page.ok) {
        setMoreError(page.error);
        return;
      }
      setState((previous) =>
        previous.type === 'loaded'
          ? { type: 'loaded', items: [...previous.items, ...page.items], nextCursor: page.nextCursor }
          : previous,
      );
    });
  }, [state, loadingMore, fetchPage]);

  // 絞り込みを変えたら、読み込むまでのあいだも前の条件の続きを読み込まない（前のカーソルは使えないため）
  /**
   * 絞り込みを変え、前の条件の読み込みの結果と続きを使わないようにします。
   *
   * @param next - 新しい絞り込み
   */
  const setFilter = useCallback((next: ClosetFilter) => {
    generation.current.current++;
    setFilterState(next);
    setLoadingMore(false);
    setMoreError(null);
    setState((previous) => (previous.type === 'loaded' ? { ...previous, nextCursor: null } : previous));
  }, []);

  return { filter, setFilter, state, loadingMore, moreError, loadMore, reload: () => void loadFirst() };
}
