import { router } from 'expo-router';

import { useMockStore } from '@/mocks/MockStore';

/** 着用履歴詳細のロジック。 */
export function useWearRecord(id: string) {
  const { wearHistory, items } = useMockStore();
  const record = wearHistory.find((value) => value.id === id);

  return {
    record,
    /** クローゼットに残っているアイテムだけ、アイテム詳細を開ける */
    canOpenItem: (itemId: string) => items.some((item) => item.id === itemId),
    openItem: (itemId: string) => router.push({ pathname: '/items/[id]', params: { id: itemId } }),
    back: () => router.back(),
  };
}
