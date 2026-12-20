import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Dialog, ToggleChip } from '@/shared/components';
import { colors, fontFamily, fontSize, radius, spacing } from '@/shared/theme';

import { useItemForm } from '../hooks/useItemForm';
import type { Item, ItemInput } from '../types';

type ItemFormDialogProps = {
  visible: boolean;
  /** 編集するアイテム。未指定なら追加 */
  item?: Item;
  onClose: () => void;
  onSubmit: (input: ItemInput) => void;
};

const textFields = [
  ['name', 'アイテム名'],
  ['color', 'カラー'],
  ['material', '素材'],
  ['season', 'シーズン'],
  ['brand', 'ブランド'],
] as const;

/** アイテムの追加・編集ダイアログ。 */
export function ItemFormDialog({ visible, item, onClose, onSubmit }: ItemFormDialogProps) {
  const form = useItemForm(visible, item);

  return (
    <Dialog
      visible={visible}
      title={item ? 'アイテムを編集' : 'アイテムを追加'}
      onClose={onClose}
      submit={{ label: '保存する', onPress: () => onSubmit(form.input), disabled: !form.canSubmit }}
    >
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.fields}>
          {textFields.map(([key, label]) => (
            <View key={key} style={styles.field}>
              <AppText size="sm" style={styles.label}>
                {label}
              </AppText>
              <TextInput
                value={form.input[key]}
                onChangeText={(value) => form.setField(key, value)}
                maxLength={60}
                accessibilityLabel={label}
                placeholder={key === 'name' ? '必須（入力すると保存できます）' : undefined}
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
          ))}
          <View style={styles.field}>
            <AppText size="sm" style={styles.label}>
              カテゴリー
            </AppText>
            <View style={styles.categories} accessibilityRole="radiogroup" accessibilityLabel="カテゴリー">
              {form.categories.map((category) => (
                <ToggleChip
                  key={category}
                  label={category}
                  selected={form.input.category === category}
                  onPress={() => form.setField('category', category)}
                  role="radio"
                  style={styles.category}
                />
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 420,
  },
  fields: {
    gap: 7,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  label: {
    width: 86,
  },
  input: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: colors.borderControl,
    borderRadius: radius.sm,
    backgroundColor: colors.inputBackground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.lg,
    color: colors.text,
  },
  categories: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  category: {
    paddingHorizontal: spacing.sm,
  },
});
