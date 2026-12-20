import { useLocalSearchParams } from 'expo-router';

import { OutfitScreen } from '@/features/outfit';
import { mockOutfits } from '@/mocks/data';

/** 範囲外・整数でない index は先頭の提案にする */
const toOutfitIndex = (value?: string) => {
  const index = Number(value);
  return Number.isInteger(index) && index >= 0 && index < mockOutfits.length ? index : 0;
};

export default function OutfitRoute() {
  const { index, itemId } = useLocalSearchParams<{ index?: string; itemId?: string }>();
  return <OutfitScreen initialIndex={toOutfitIndex(index)} baseItemId={itemId} />;
}
