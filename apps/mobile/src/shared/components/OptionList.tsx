import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './AppText';

type OptionListProps<T extends string> = {
  options: readonly T[];
  selected: T;
  onSelect: (value: T) => void;
};

/** ダイアログ内の単一選択リスト（Web の select の置き換え）。 */
export function OptionList<T extends string>({ options, selected, onSelect }: OptionListProps<T>) {
  return (
    <View style={styles.list} accessibilityRole="radiogroup">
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
              {option}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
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
