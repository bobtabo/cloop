import { useLocalSearchParams } from 'expo-router';

import { CameraScreen } from '@/features/registration';

/** mode=add は、確認画面の「＋」から開いた画像の追加 */
export default function CameraRoute() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  return <CameraScreen adding={mode === 'add'} />;
}
