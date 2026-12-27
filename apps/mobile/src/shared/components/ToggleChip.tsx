/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './AppText';

type ToggleChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** 単一選択のグループ（radiogroup）の中で使う場合は radio */
  role?: 'button' | 'radio';
  /** 押せない（保存中など） */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * 選択式のチップ（カテゴリーの絞り込み、体感の傾向の切り替え）のコンポーネントです。
 *
 * @param props - 文言・選択中か・押したときの処理・役割
 * @returns 描画する要素
 */
export function ToggleChip({ label, selected, onPress, role = 'button', disabled, style }: ToggleChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityState={
        role === 'radio'
          ? { checked: selected, disabled: Boolean(disabled) }
          : { selected, disabled: Boolean(disabled) }
      }
      style={[styles.chip, selected && styles.selected, disabled && styles.disabled, style]}
    >
      <AppText size="sm" weight="bold" color={selected ? colors.textOnPrimary : colors.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  disabled: {
    opacity: 0.6,
  },
});
