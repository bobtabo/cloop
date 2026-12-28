/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

type MyPageRowProps = {
  /** 左端のアイコン（Icon 名、またはプロバイダーのアイコン等の要素） */
  leading: ReactNode;
  label: string;
  /** 右側に表示する値やバッジ */
  value?: ReactNode;
  onPress?: () => void;
  /** 押せない（ほかの操作が進んでいるあいだなど） */
  disabled?: boolean;
  /** 読み上げの名前（省略すると label） */
  accessibilityLabel?: string;
  danger?: boolean;
  first?: boolean;
};

/**
 * マイページのパネル内の 1 行のコンポーネントです。
 * onPress があれば、右端に「>」を表示します。
 *
 * @param props - 前に置く要素・項目名・値・押したときの処理・危険な操作か・最初の行か
 * @returns 描画する要素
 */
export function MyPageRow({
  leading,
  label,
  value,
  onPress,
  disabled,
  accessibilityLabel,
  danger,
  first,
}: MyPageRowProps) {
  const color = danger ? colors.danger : colors.text;
  const content = (
    <>
      <View style={styles.leading}>{leading}</View>
      <AppText size="sm" weight="bold" color={color} style={styles.label}>
        {label}
      </AppText>
      {typeof value === 'string' || typeof value === 'number' ? <AppText size="sm">{value}</AppText> : value}
      {onPress && <Icon name="right" size={15} color={color} />}
    </>
  );

  if (!onPress) return <View style={[styles.row, !first && styles.divider]}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [styles.row, !first && styles.divider, (pressed || disabled) && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    paddingHorizontal: spacing.xxs,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: colors.border,
  },
  pressed: {
    opacity: 0.7,
  },
  leading: {
    width: 25,
    alignItems: 'center',
  },
  label: {
    flex: 1,
  },
});
