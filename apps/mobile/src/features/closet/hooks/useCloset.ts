/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { categoryFilters, type ClosetFilter, NO_FILTER } from '../types';
import { useClosetPages } from './useClosetPages';

export { CLOSET_PAGE_SIZE, type ClosetState, FILTER_DELAY_MS } from '../types/closet-list';

/**
 * クローゼットの画面のロジックです。
 * アイテムを絞り込み（キーワード・カテゴリー・お気に入り）で読み込み、続きはカーソルで読み込みます。
 *
 * @param initialCategory - 遷移元から渡されたカテゴリー（マイページのワードローブなど）
 * @returns 状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useCloset(initialCategory?: string) {
  const [filter, setFilterState] = useState<ClosetFilter>(NO_FILTER);
  const pages = useClosetPages(filter);

  /**
   * 絞り込みを変え、前の条件の読み込みの結果を使わないようにします。
   *
   * @param next - 新しい絞り込み
   */
  const setFilter = (next: ClosetFilter) => {
    pages.invalidate();
    setFilterState(next);
  };

  // 遷移元から渡されたカテゴリーは、変わったときに描画の中で適用する（effect で状態を変えると描画がやり直しになる）
  const [appliedCategory, setAppliedCategory] = useState<string | undefined>(undefined);
  const category = categoryFilters.find((value) => value === initialCategory);
  if (initialCategory !== appliedCategory) {
    setAppliedCategory(initialCategory);
    if (category) {
      // 前の条件の続きの読み込みは、絞り込みが変わって effect を片付けるときに捨てられる
      setFilterState({ ...NO_FILTER, category: category === 'all' ? null : category });
      // 前の条件のカーソルは使えないため、読み込むまでのあいだも続きを読み込めないようにする
      pages.forgetCursor();
    }
  }

  useEffect(() => {
    // 適用したら URL から外す、同じカテゴリで再び遷移したときも、改めて適用されるようにする
    if (category) router.setParams({ category: undefined });
  }, [category]);

  return {
    filter,
    /**
     * キーワードの絞り込みを変えます。
     *
     * @param keyword - キーワード
     */
    setKeyword: (keyword: string) => setFilter({ ...filter, keyword }),
    /**
     * カテゴリーの絞り込みを変えます。
     *
     * @param next - カテゴリー（すべてなら null）
     */
    setCategory: (next: Category | null) => {
      if (next !== filter.category) setFilter({ ...filter, category: next });
    },
    /** お気に入りだけに絞るかを切り替えます。 */
    toggleFavoriteOnly: () => setFilter({ ...filter, favoriteOnly: !filter.favoriteOnly }),
    categories: Category.codes,
    state: pages.state,
    loadingMore: pages.loadingMore,
    moreError: pages.moreError,
    loadMore: pages.loadMore,
    reload: pages.reload,
    /** アイテムの登録を開きます。 */
    openRegistration: () => router.push('/items/new'),
    /**
     * アイテム詳細を開きます。
     *
     * @param id - アイテムの ID
     */
    openItem: (id: number) => router.push({ pathname: '/items/[id]', params: { id: String(id) } }),
  };
}

/** クローゼットの画面のロジックの戻り値。 */
export type Closet = ReturnType<typeof useCloset>;
