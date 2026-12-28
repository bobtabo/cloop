/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { WarmSurface } from './WarmSurface';

type EmptyStateProps = {
  icon: IconName;
  /** 例：アイテムはまだありません */
  title: string;
  /** 次にすることの案内 */
  message: string;
  /** 登録への導線などのボタン */
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * 空の表示のコンポーネントです（#41）。
 * 何も無いことと、次にすることを案内します。
 *
 * @param props - アイコン・見出し・説明・次の操作
 * @returns 描画する要素
 */
export function EmptyState({ icon, title, message, action, style }: EmptyStateProps) {
  return (
    <WarmSurface style={[styles.surface, style]}>
      <View style={styles.content} accessible accessibilityLabel={`${title}。${message.replaceAll('\n', '')}`}>
        <Icon name={icon} size={36} />
        <AppText size="xl" weight="extrabold" align="center" accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
        <AppText size="sm" align="center" style={styles.message}>
          {message}
        </AppText>
      </View>
      {action && <View style={styles.action}>{action}</View>}
    </WarmSurface>
  );
}

const styles = StyleSheet.create({
  surface: {
    paddingVertical: 28,
    paddingHorizontal: spacing.md,
  },
  content: {
    alignItems: 'center',
  },
  title: {
    marginTop: spacing.sm,
  },
  message: {
    marginTop: 9,
  },
  action: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
  },
});
