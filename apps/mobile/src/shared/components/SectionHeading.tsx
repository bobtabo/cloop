/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type SectionHeadingProps = {
  title: string;
  /** 右端のリンク（「すべて見る」等） */
  action?: { label: string; onPress: () => void };
};

/**
 * セクションの見出しと、右端のリンクのコンポーネントです。
 *
 * @param props - 見出し・右端の操作
 * @returns 描画する要素
 */
export function SectionHeading({ title, action }: SectionHeadingProps) {
  return (
    <View style={styles.row}>
      <AppText size="xl" weight="extrabold" accessibilityRole="header">
        {title}
      </AppText>
      {action && (
        <Pressable onPress={action.onPress} accessibilityRole="link" style={styles.action}>
          <AppText size="sm" weight="bold">
            {action.label}
          </AppText>
          <Icon name="right" size={16} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: spacing.xxs,
  },
});
