import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

import { useMockStore } from '@/mocks/MockStore';
import { useToast } from '@/shared/components';

import { categoryFilters, type CategoryFilter, type ItemInput } from '../types';

/**
 * クローゼット画面のロジック（検索・カテゴリの絞り込み・アイテムの追加）。
 * initialCategory はマイページの「マイワードローブ」から遷移したときのカテゴリ。
 */
export function useCloset(initialCategory?: string) {
  const { items, addItem } = useMockStore();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<CategoryFilter>('すべて');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    const category = categoryFilters.find((value) => value === initialCategory);
    if (category) {
      setFilter(category);
      setQuery('');
      // 適用したら URL から外す。同じカテゴリで再び遷移したときも、改めて適用されるようにする
      router.setParams({ category: undefined });
    }
  }, [initialCategory]);

  const visibleItems = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ja');
    return items.filter(
      (item) =>
        (filter === 'すべて' || item.category === filter) &&
        [item.name, item.color, item.category].some((value) => value.toLocaleLowerCase('ja').includes(normalized)),
    );
  }, [items, filter, query]);

  const submitNewItem = (input: ItemInput) => {
    const item = addItem(input);
    setFormOpen(false);
    router.push({ pathname: '/items/[id]', params: { id: item.id } });
    showToast('アイテムを追加しました');
  };

  return {
    filters: categoryFilters,
    filter,
    setFilter,
    query,
    setQuery,
    visibleItems,
    formOpen,
    openForm: () => setFormOpen(true),
    closeForm: () => setFormOpen(false),
    submitNewItem,
    openItem: (id: string) => router.push({ pathname: '/items/[id]', params: { id } }),
  };
}
