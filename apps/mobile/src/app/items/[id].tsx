import { useLocalSearchParams } from 'expo-router';

import { ItemDetailScreen } from '@/features/closet';

export default function ItemDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ItemDetailScreen id={id} />;
}
