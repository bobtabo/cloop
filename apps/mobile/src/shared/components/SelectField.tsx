/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type SelectFieldProps = {
  /**
   * 入力欄の上の見出し。
   * 画面側で見出しを置く場合は省略し、accessibilityLabel で項目名を渡す
   */
  label?: string;
  accessibilityLabel?: string;
  value: string;
  onPress: () => void;
  /** 値の左に置く見本（カラー等） */
  leading?: ReactNode;
};

/**
 * 選択式の入力欄のコンポーネントです（Web の select の置き換え）。
 * タップで選択肢のダイアログを開きます。
 *
 * @param props - 項目名・読み上げの文言・値・押したときの処理・前に置く要素
 * @returns 描画する要素
 */
export function SelectField({ label, accessibilityLabel, value, onPress, leading }: SelectFieldProps) {
  const name = label ?? accessibilityLabel ?? '';
  return (
    <View style={styles.field}>
      {label && (
        <AppText size="sm" weight="bold" color={colors.textMuted}>
          {label}
        </AppText>
      )}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${name}：${value}`}
        accessibilityHint="選択肢を開きます"
        style={({ pressed }) => [styles.control, pressed && styles.pressed]}
      >
        {leading}
        <AppText size="lg" weight="semibold" style={styles.value}>
          {value}
        </AppText>
        <Icon name="down" size={20} />
      </Pressable>
    </View>
  );
}

/** 入力欄の枠（TextInput にも使う） */
export const fieldStyles = StyleSheet.create({
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderControl,
    borderRadius: radius.sm,
    backgroundColor: colors.inputBackground,
  },
});

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  control: fieldStyles.control,
  pressed: {
    opacity: 0.8,
  },
  value: {
    flex: 1,
  },
});
