import { useLocalSearchParams } from 'expo-router';

import { AlbumScreen } from '@/features/registration';

/** mode=add は、確認画面の「＋」から開いた画像の追加 */
export default function AlbumRoute() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  return <AlbumScreen adding={mode === 'add'} />;
}
