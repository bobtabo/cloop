/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Color } from '@cloop/shared';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

import { useMockStore } from '@/mocks/MockStore';

import { categoryFilters, type CategoryFilter } from '../types';

/**
 * クローゼット画面のロジック（検索・カテゴリーの絞り込み・アイテム登録への遷移）です。
 *
 * initialCategory は、マイページの「マイワードローブ」から遷移したときのカテゴリーです。
 *
 * @param initialCategory - 最初に絞り込むカテゴリー
 * @returns 画面の状態と操作
 */
export function useCloset(initialCategory?: string) {
  const { items } = useMockStore();
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');

  // 遷移元から渡されたカテゴリは、変わったときに描画の中で適用する（effect で状態を変えると描画がやり直しになる）
  const [appliedCategory, setAppliedCategory] = useState<string | undefined>(undefined);
  const category = categoryFilters.find((value) => value === initialCategory);
  if (initialCategory !== appliedCategory) {
    setAppliedCategory(initialCategory);
    if (category) {
      setFilter(category);
      setQuery('');
    }
  }

  useEffect(() => {
    // 適用したら URL から外す。同じカテゴリで再び遷移したときも、改めて適用されるようにする
    if (category) router.setParams({ category: undefined });
  }, [category]);

  const visibleItems = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ja');
    return items.filter(
      (item) =>
        (filter === 'all' || item.category === filter) &&
        [item.name, Color.label(item.color), Category.label(item.category)].some((value) =>
          value.toLocaleLowerCase('ja').includes(normalized),
        ),
    );
  }, [items, filter, query]);

  return {
    filters: categoryFilters,
    filter,
    setFilter,
    query,
    setQuery,
    visibleItems,
    /** クローゼットにアイテムが 1 件も無い（検索・絞り込みの該当なしとは区別する） */
    isEmpty: items.length === 0,
    openRegistration: () => router.push('/items/new'),
    openItem: (id: string) => router.push({ pathname: '/items/[id]', params: { id } }),
  };
}
