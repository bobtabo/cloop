/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, View } from 'react-native';

import { AiProgress, ErrorState, PillButton, Screen, ScreenHeader } from '@/shared/components';
import { spacing } from '@/shared/theme';

import { useSuggestionProgress } from '../hooks/useSuggestionProgress';

/**
 * コーディネート提案中の画面のコンポーネントです。
 * AI の提案の段階を表示し、失敗したら再試行・条件の変更ができます。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SuggestionProgressScreen() {
  const progress = useSuggestionProgress();

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="コーディネート提案" onBack={progress.back} />
      {progress.error ? (
        <View style={styles.error}>
          <ErrorState
            message={progress.error.message}
            onRetry={progress.error.action === 'retry' ? progress.retry : undefined}
          />
          <PillButton label="条件を変更する" onPress={progress.back} />
        </View>
      ) : (
        <AiProgress title="コーディネート提案中" steps={progress.steps} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: {
    gap: spacing.md,
  },
});
