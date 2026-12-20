import { router } from 'expo-router';

import { mockOutfits } from '@/mocks/data';
import { useMockStore } from '@/mocks/MockStore';

/** 着用履歴画面のロジック。コーデの画像・タグはモックの提案から引く。 */
export function useWearHistory() {
  const { wearHistory } = useMockStore();

  const records = wearHistory.map((record) => {
    const outfit = mockOutfits.find((entry) => entry.id === record.outfitId);
    return { ...record, image: outfit?.thumbnail, tags: outfit?.tags ?? [] };
  });

  return {
    records,
    suggestOutfit: () => router.push({ pathname: '/outfit', params: { index: '0' } }),
  };
}
