/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { Category } from '@cloop/shared';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import { categoryFilters, type ClosetFilter, type ItemSummary, NO_FILTER } from '../types';

/** 絞り込みを変えてから読み込むまでの時間（キーワードを打っているあいだは読み込まない）。 */
export const FILTER_DELAY_MS = 250;

/** 1 回に読み込む件数。 */
export const CLOSET_PAGE_SIZE = 30;

/** 一覧の読み込みの状態。 */
export type ClosetState =
  | { type: 'loading' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; items: ItemSummary[]; nextCursor: string | null };

/**
 * クローゼットの画面のロジックです。アイテムを絞り込み（キーワード・カテゴリー・お気に入り）で読み込み、続きはカーソルで読み込みます。
 *
 * @param initialCategory - 遷移元から渡されたカテゴリー（マイページのワードローブなど）
 * @returns 状態と操作
 */
export function useCloset(initialCategory?: string) {
  const api = useApi();
  const [filter, setFilterState] = useState<ClosetFilter>(NO_FILTER);
  const [state, setState] = useState<ClosetState>({ type: 'loading' });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<ApiError | null>(null);
  // 読み込みが重なったら（絞り込みを続けて変えたときなど）、最後に始めた読み込みの結果だけを使う
  const generation = useRef({ current: 0 });

  // 絞り込みを変えたら、読み込むまでのあいだも前の条件の続きを読み込まない（前のカーソルは使えないため）
  const setFilter = useCallback((next: ClosetFilter) => {
    generation.current.current++;
    setFilterState(next);
    setLoadingMore(false);
    setMoreError(null);
    setState((previous) => (previous.type === 'loaded' ? { ...previous, nextCursor: null } : previous));
  }, []);

  // 遷移元から渡されたカテゴリーは、変わったときに描画の中で適用する（effect で状態を変えると描画がやり直しになる）
  const [appliedCategory, setAppliedCategory] = useState<string | undefined>(undefined);
  const category = categoryFilters.find((value) => value === initialCategory);
  if (initialCategory !== appliedCategory) {
    setAppliedCategory(initialCategory);
    if (category) {
      // 前の条件の続きの読み込みは、絞り込みが変わって effect を片付けるときに捨てられる
      setFilterState({ ...NO_FILTER, category: category === 'all' ? null : category });
      setLoadingMore(false);
      setMoreError(null);
    }
  }

  useEffect(() => {
    // 適用したら URL から外す。同じカテゴリで再び遷移したときも、改めて適用されるようにする
    if (category) router.setParams({ category: undefined });
  }, [category]);

  const fetchPage = useCallback(
    async (cursor: string | null) => {
      const keyword = filter.keyword.trim();
      try {
        const response = await api.GET('/items', {
          params: {
            query: {
              ...(keyword ? { keyword } : {}),
              ...(filter.category ? { categories: [filter.category] } : {}),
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
          ? { type: 'loaded', items: [...previous.items, ...page.items], nextCursor: page.nextCursor }
          : previous,
      );
    });
  }, [state, loadingMore, fetchPage]);

  return {
    filter,
    setKeyword: (keyword: string) => setFilter({ ...filter, keyword }),
    setCategory: (next: Category | null) => setFilter({ ...filter, category: next }),
    toggleFavoriteOnly: () => setFilter({ ...filter, favoriteOnly: !filter.favoriteOnly }),
    categories: Category.codes,
    state,
    loadingMore,
    moreError,
    loadMore,
    reload: () => void loadFirst(),
    openRegistration: () => router.push('/items/new'),
    openItem: (id: number) => router.push({ pathname: '/items/[id]', params: { id: String(id) } }),
  };
}

/** クローゼットの画面のロジックの戻り値。 */
export type Closet = ReturnType<typeof useCloset>;
