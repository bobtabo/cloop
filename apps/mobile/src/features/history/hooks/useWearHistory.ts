import { router } from 'expo-router';

import { useMockStore } from '@/mocks/MockStore';

/** 着用履歴画面のロジック。 */
export function useWearHistory() {
  const { wearHistory } = useMockStore();

  return {
    records: wearHistory,
    suggestOutfit: () => router.push({ pathname: '/outfit', params: { index: '0' } }),
  };
}
