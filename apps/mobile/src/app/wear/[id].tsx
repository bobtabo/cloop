import { useLocalSearchParams } from 'expo-router';

import { WearRecordScreen } from '@/features/history';

export default function WearRecordRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WearRecordScreen id={id} />;
}
