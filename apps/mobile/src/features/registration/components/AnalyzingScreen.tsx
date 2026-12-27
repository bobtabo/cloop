/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, View } from 'react-native';

import { AiProgress, AppText, ErrorState, PillButton, Screen } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import { useAnalysis } from '../hooks/useAnalysis';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';

/**
 * AI 画像解析中の画面のコンポーネントです。解析の段階ごとに、進み具合を表示します。
 *
 * @returns 描画する要素
 */
export function AnalyzingScreen() {
  return (
    <RequirePhoto>
      <AnalyzingContent />
    </RequirePhoto>
  );
}

/**
 * AI 画像解析中の画面の中身のコンポーネントです。
 *
 * @returns 描画する要素
 */
function AnalyzingContent() {
  const analysis = useAnalysis();

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={analysis.back} />
      {analysis.error ? (
        <View style={styles.result}>
          <ErrorState
            message={analysis.error.message}
            onRetry={analysis.error.action === 'reselectImage' ? undefined : analysis.retry}
          />
          <PillButton label="画像を選び直す" onPress={analysis.back} />
        </View>
      ) : analysis.empty ? (
        <View style={styles.result}>
          <AppText size="md" weight="bold" align="center" color={colors.textMuted} accessibilityRole="alert">
            {analysis.empty}
          </AppText>
          <PillButton label="画像を選び直す" variant="primary" onPress={analysis.back} />
        </View>
      ) : (
        <AiProgress title="AI画像解析中" steps={analysis.steps} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  result: {
    gap: spacing.lg,
    paddingTop: spacing.xl,
  },
});
