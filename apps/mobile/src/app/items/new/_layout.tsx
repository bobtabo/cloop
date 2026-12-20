import { Stack } from 'expo-router';

import { RegistrationProvider } from '@/features/registration';
import { colors } from '@/shared/theme';

/** アイテム登録フロー。フロー内の画面で登録中の状態を共有する。 */
export default function RegistrationLayout() {
  return (
    <RegistrationProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="analyzing" options={{ animation: 'fade' }} />
        <Stack.Screen name="select" options={{ animation: 'fade' }} />
        {/* 登録後は、スワイプで編集画面に戻れないようにする */}
        <Stack.Screen name="complete" options={{ animation: 'fade', gestureEnabled: false }} />
      </Stack>
    </RegistrationProvider>
  );
}
