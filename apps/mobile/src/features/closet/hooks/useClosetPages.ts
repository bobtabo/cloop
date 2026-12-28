/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import type { ClosetFilter, ItemSummary } from '../types';
import { CLOSET_PAGE_SIZE, type ClosetState, FILTER_DELAY_MS } from '../types/closet-list';

/** 1 ページの読み込みの結果 */
type PageResult = { ok: true; items: ItemSummary[]; nextCursor: string | null } | { ok: false; error: ApiError };

/**
 * 絞り込みの条件に合うアイテムを、1 ページ読み込みます。
 *
 * @param api - API のクライアント
 * @param filter - 絞り込みの条件
 * @param cursor - 続きを読み込むカーソル（はじめからなら null）
 * @returns 読み込んだアイテムと次のカーソル、または失敗
 */
async function fetchClosetPage(
  api: ReturnType<typeof useApi>,
  filter: ClosetFilter,
  cursor: string | null,
): Promise<PageResult> {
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
    if (!response.data) return { ok: false, error: apiErrorOf(response) };
    return { ok: true, items: response.data.items, nextCursor: response.data.next_cursor };
  } catch {
    return { ok: false, error: networkError() };
  }
}

/**
 * 絞り込みの条件に合うアイテムの一覧を、はじめから・続きをカーソルで読み込みます。
 * 読み込みが重なったら（絞り込みを続けて変えたときなど）、最後に始めた読み込みの結果だけを使います。
 * ほかの画面から戻ったときは、読み込み中の表示を出さずに読み込み直します。
 *
 * @param filter - 絞り込みの条件
 * @returns 一覧の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useClosetPages(filter: ClosetFilter) {
  const api = useApi();
  const [state, setState] = useState<ClosetState>({ type: 'loading' });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<ApiError | null>(null);
  const generation = useRef({ current: 0 });

  /**
   * 前の条件の続きを読み込めないようにします（前のカーソルは使えないため）。
   * 描画の中でも呼べるよう、状態だけを変えます。
   */
  const forgetCursor = () => {
    setLoadingMore(false);
    setMoreError(null);
    setState((previous) => (previous.type === 'loaded' ? { ...previous, nextCursor: null } : previous));
  };

  /**
   * はじめから読み込み直します。
   * quiet なら読み込み中の表示を出さず、届いた一覧で置き換えます（ほかの画面から戻ったとき）。
   * quiet で読み込めなければ、表示中の一覧とそのカーソル（previousCursor）に戻し、エラーを出します。
   */
  const loadFirst = useCallback(
    async (quiet = false, previousCursor: string | null = null) => {
      const current = ++generation.current.current;
      // 読み込み直すあいだは、前のカーソルで続きを読み込めないようにする（読み込み直した一覧に、飛ばした続きを足さないため）
      setState((previous) =>
        !quiet ? { type: 'loading' } : previous.type === 'loaded' ? { ...previous, nextCursor: null } : previous,
      );
      // 続きの読み込みの途中でも、その結果は使わないため、読み込み中の表示を戻す
      setLoadingMore(false);
      setMoreError(null);
      const page = await fetchClosetPage(api, filter, null);
      if (current !== generation.current.current) return;
      // 戻ったときの読み込み直しに失敗しても、表示中の一覧は残し、続きも読み込めるようにする
      if (quiet && !page.ok) {
        setState((previous) =>
          previous.type === 'loaded'
            ? { ...previous, nextCursor: previousCursor }
            : // まだ一覧を出していなければ（はじめの読み込みの途中で戻ったとき）、ふつうのエラーにする
              { type: 'error', error: page.error },
        );
        setMoreError(page.error);
        return;
      }
      setState(
        page.ok
          ? { type: 'loaded', items: page.items, nextCursor: page.nextCursor }
          : { type: 'error', error: page.error },
      );
    },
    [api, filter],
  );

  useEffect(() => {
    const loads = generation.current;
    // 絞り込みを変えたら、少し待ってから、はじめから読み込み直す
    const timer = setTimeout(() => void loadFirst(), FILTER_DELAY_MS);
    return () => {
      clearTimeout(timer);
      loads.current++;
    };
  }, [loadFirst]);

  // アイテム詳細で編集・削除・お気に入りを変えて戻ったときに、一覧を読み込み直す（はじめに開いたときは上の effect が読み込む）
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
    void fetchClosetPage(api, filter, state.nextCursor).then((page) => {
      // 絞り込みを変えたあとに届いた結果は使わない
      if (current !== generation.current.current) return;
      setLoadingMore(false);
      if (!page.ok) return setMoreError(page.error);
      setState((previous) =>
        previous.type === 'loaded'
          ? { type: 'loaded', items: [...previous.items, ...page.items], nextCursor: page.nextCursor }
          : previous,
      );
    });
  }, [api, filter, state, loadingMore]);

  return {
    state,
    loadingMore,
    moreError,
    loadMore,
    /** 最初のページから読み込み直します。 */
    reload: () => void loadFirst(),
    forgetCursor,
    /** 絞り込みを変えたときに、始まっている読み込みの結果を使わず、前の条件の続きも読み込まないようにします。 */
    invalidate: () => {
      generation.current.current++;
      forgetCursor();
    },
  };
}
