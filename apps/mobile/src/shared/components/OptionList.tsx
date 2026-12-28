/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './AppText';

type OptionListProps<T extends string> = {
  options: readonly T[];
  /** 選んでいる値（まだ選んでいなければ null） */
  selected: T | null;
  onSelect: (value: T) => void;
  /**
   * 選択肢の表示名（区分値のコードを表示名にする、例：Region.label）。
   * 省略すると値をそのまま出す
   */
  labelOf?: (value: T) => string;
};

/**
 * ダイアログ内の単一選択リストのコンポーネントです（Web の select の置き換え）。
 * 選択肢が多いとき（47 都道府県など）はスクロールします。
 *
 * @param props - 選択肢・選択中の値・選んだときの処理・表示名の作り方
 * @returns 描画する要素
 */
export function OptionList<T extends string>({ options, selected, onSelect, labelOf = String }: OptionListProps<T>) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.list}
      accessibilityRole="radiogroup"
      persistentScrollbar
    >
      {options.map((option) => {
        const isSelected = option === selected;
        return (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            style={[styles.option, isSelected && styles.selected]}
          >
            <AppText
              size="md"
              weight={isSelected ? 'bold' : 'regular'}
              color={isSelected ? colors.textOnPrimary : colors.text}
            >
              {labelOf(option)}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 400,
  },
  list: {
    gap: spacing.xs,
  },
  option: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
  },
  selected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
});
