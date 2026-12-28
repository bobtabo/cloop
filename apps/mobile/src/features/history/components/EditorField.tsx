/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

/**
 * 項目名・入力欄・誤りの文言のコンポーネントです。
 *
 * @param props - 項目名・誤り・入力欄
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function EditorField({ label, error, children }: { label: string; error: string | null; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <AppText size="md" weight="extrabold">
        {label}
      </AppText>
      {children}
      {error && (
        <AppText size="sm" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
});
