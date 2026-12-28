/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Stack } from 'expo-router';

import { RegistrationProvider } from '@/features/registration';
import { colors } from '@/shared/theme';

/**
 * アイテム登録フローのレイアウトのコンポーネントです。
 * フロー内の画面で、登録中の状態を共有します。
 *
 * @returns 描画する要素
 */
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
