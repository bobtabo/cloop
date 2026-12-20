import { useLocalSearchParams } from 'expo-router';

import { ClosetScreen } from '@/features/closet';

export default function ClosetRoute() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  return <ClosetScreen initialCategory={category} />;
}
