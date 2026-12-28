/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

type DetailRowProps = {
  label: string;
  value: string;
  muted?: boolean;
  leading?: ReactNode;
  last?: boolean;
};

/**
 * 詳細の 1 行（項目名と値）のコンポーネントです。
 *
 * @param props - 項目名・値・薄く表示するか・前に置く要素・最後の行か
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function DetailRow({ label, value, muted, leading, last }: DetailRowProps) {
  return (
    <View style={[styles.row, last && styles.lastRow]} accessible accessibilityLabel={`${label}：${value}`}>
      <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
        {label}
      </AppText>
      <View style={styles.value}>
        {leading}
        <AppText size="md" weight="semibold" color={muted ? colors.textMuted : colors.text} style={styles.valueText}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 40,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.border,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  label: {
    width: 108,
  },
  value: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  valueText: {
    flex: 1,
  },
});
