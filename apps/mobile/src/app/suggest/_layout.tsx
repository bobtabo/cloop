/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Stack } from 'expo-router';

import { SuggestionFlowProvider } from '@/features/outfit';
import { colors } from '@/shared/theme';

/**
 * コーディネート提案フローのレイアウトのコンポーネントです。
 * フロー内の画面で、提案条件・提案結果を共有します。
 *
 * @returns 描画する要素
 */
export default function SuggestionLayout() {
  return (
    <SuggestionFlowProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="analyzing" options={{ animation: 'fade' }} />
        <Stack.Screen name="proposal" options={{ animation: 'fade' }} />
      </Stack>
    </SuggestionFlowProvider>
  );
}
