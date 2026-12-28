/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { PillButton } from './PillButton';

type ErrorStateProps = {
  /** エラーの文言（describeApiError などで作る） */
  message: string;
  /** 指定すると「再試行」のボタンを出す（#41） */
  onRetry?: () => void;
  retrying?: boolean;
};

/**
 * 読み込みに失敗したときの表示のコンポーネントです。
 * 文言と、再試行の操作を出します。
 *
 * @param props - 文言・再試行の処理・再試行中か
 * @returns 描画する要素
 */
export function ErrorState({ message, onRetry, retrying }: ErrorStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.content} accessible accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Icon name="cloud" size={36} color={colors.danger} />
        <AppText size="md" align="center">
          {message}
        </AppText>
      </View>
      {onRetry && <PillButton label="再試行" icon="refresh" onPress={onRetry} busy={retrying} style={styles.retry} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  content: {
    alignItems: 'center',
    gap: spacing.md,
  },
  retry: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
  },
});
