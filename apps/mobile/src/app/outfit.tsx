import { useLocalSearchParams } from 'expo-router';

import { OutfitScreen } from '@/features/outfit';

export default function OutfitRoute() {
  const { index, itemId } = useLocalSearchParams<{ index?: string; itemId?: string }>();
  return <OutfitScreen initialIndex={Number(index ?? 0) || 0} baseItemId={itemId} />;
}
