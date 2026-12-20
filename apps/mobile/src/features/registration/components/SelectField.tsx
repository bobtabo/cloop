import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

type SelectFieldProps = {
  label: string;
  value: string;
  onPress: () => void;
  /** 値の左に置く見本（カラー等） */
  leading?: ReactNode;
};

/** 選択式の入力欄（Web の select の置き換え）。タップで選択肢のダイアログを開く。 */
export function SelectField({ label, value, onPress, leading }: SelectFieldProps) {
  return (
    <View style={styles.field}>
      <AppText size="sm" weight="bold" color={colors.textMuted}>
        {label}
      </AppText>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}：${value}`}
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
