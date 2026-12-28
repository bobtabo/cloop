/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadow, spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type PanelProps = {
  title?: string;
  icon?: IconName;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * 角丸・影付きのカードのコンポーネントです。
 * 見出し（アイコン付き）を任意で表示します。
 *
 * @param props - 見出し・アイコン・中身
 * @returns 描画する要素
 */
export function Panel({ title, icon, children, style }: PanelProps) {
  return (
    <View style={[styles.panel, style]}>
      {title && (
        <View style={styles.heading}>
          {icon && <Icon name={icon} />}
          <AppText size="xl" weight="extrabold" accessibilityRole="header">
            {title}
          </AppText>
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: radius.lg,
    marginBottom: 10,
    ...shadow.card,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 37,
  },
});
