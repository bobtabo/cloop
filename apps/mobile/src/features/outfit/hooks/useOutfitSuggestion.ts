import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import type { Item } from '@/features/closet/types';
import { weatherConditions } from '@/features/history/types';
import { today } from '@/features/history/types/date';
import { mockOutfits, mockWeather } from '@/mocks/data';
import { useMockStore } from '@/mocks/MockStore';
import { useToast } from '@/shared/components';

/** アイテムを主役にした提案（モック）。主役と、組み合わせるアイテム。 */
export type ItemBasedSuggestion = {
  base: Item;
  companion?: Item;
};


/**
 * コーディネート提案画面のロジック。
 * AI の提案はモック（固定の 3 件）。アイテム詳細の「コーデに使う」から来た場合は、
 * そのアイテムを主役にした組み合わせを 1 件目に表示する。
 */
export function useOutfitSuggestion(initialIndex = 0, baseItemId?: string) {
  const { items, outfitFeedback, toggleOutfitFeedback, addWearRecord, settings } = useMockStore();
  const { showToast } = useToast();
  const [index, setIndex] = useState(initialIndex);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setIndex(initialIndex), [initialIndex, baseItemId]);

  const outfit = mockOutfits[index] ?? mockOutfits[0];
  const baseItem = items.find((item) => item.id === baseItemId);

  // ニット（サンプルのコーデの主役）以外を選んだときだけ、アイテムを主役にした組み合わせを作る
  let itemBased: ItemBasedSuggestion | undefined;
  if (baseItem && baseItem.id !== 'knit' && index === 0) {
    const companionCategory = baseItem.category === 'ボトムス' ? 'トップス' : 'ボトムス';
    itemBased = { base: baseItem, companion: items.find((item) => item.category === companionCategory && item.image) };
  }

  // 評価はコーデごとに保持する。アイテムを主役にした組み合わせは、主役のアイテムごとに分ける
  const feedbackKey = itemBased ? `item:${itemBased.base.id}` : outfit.id;
  const tags = itemBased ? [itemBased.base.category, ...(itemBased.companion ? [itemBased.companion.category] : [])] : outfit.tags;

  const description = itemBased
    ? `${itemBased.base.name}を主役に${itemBased.companion ? `、${itemBased.companion.name}を合わせた` : 'した'}コーデです。`
    : outfit.description;

  return {
    outfit,
    itemBased,
    description,
    tags,
    index,
    total: mockOutfits.length,
    select: setIndex,
    suggestAnother: () => setIndex((current) => (current + 1) % mockOutfits.length),
    feedback: outfitFeedback[feedbackKey],
    like: () => toggleOutfitFeedback(feedbackKey, 'like'),
    dislike: () => toggleOutfitFeedback(feedbackKey, 'dislike'),
    menuOpen,
    openMenu: () => setMenuOpen(true),
    closeMenu: () => setMenuOpen(false),
    recordWorn: () => {
      // 表示中のコーデのアイテムを、今日の着用として記録する。評価は後から登録する（#3 §3）
      const condition = weatherConditions.find((value) => value === mockWeather.condition);
      const worn = itemBased
        ? [itemBased.base, ...(itemBased.companion ? [itemBased.companion] : [])].map(({ id, name, category, image }) => ({
            id,
            name,
            category,
            image,
          }))
        : outfit.items;
      addWearRecord({
        date: today(),
        items: worn,
        // 活動地域は利用設定の地域を引き継ぐ（#3 §9 で、実際の活動地域への変更方法を検討する）
        area: settings.region,
        // 本来は実際の観測値を使う（#3 §2.1）。モックでは今日の予報を記録する
        weather: condition && { condition, highCelsius: mockWeather.highCelsius, lowCelsius: mockWeather.lowCelsius },
      });
      setMenuOpen(false);
      showToast('着用履歴に追加しました');
    },
    back: () => router.back(),
  };
}
