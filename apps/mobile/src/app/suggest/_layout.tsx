import { Stack } from 'expo-router';

import { SuggestionFlowProvider } from '@/features/outfit';
import { colors } from '@/shared/theme';

/** コーディネート提案フロー。フロー内の画面で提案条件・提案結果を共有する。 */
export default function SuggestionLayout() {
  return (
    <SuggestionFlowProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="analyzing" options={{ animation: 'fade' }} />
        <Stack.Screen name="candidates" options={{ animation: 'fade' }} />
        <Stack.Screen name="proposals" options={{ animation: 'fade' }} />
      </Stack>
    </SuggestionFlowProvider>
  );
}
