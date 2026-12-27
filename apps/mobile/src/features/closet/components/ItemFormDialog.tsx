/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Color } from '@cloop/shared';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Dialog, ToggleChip } from '@/shared/components';
import { colors, fontFamily, fontSize, radius, spacing } from '@/shared/theme';

import { useItemForm } from '../hooks/useItemForm';
import type { Item, ItemEditInput } from '../types';

type ItemFormDialogProps = {
  visible: boolean;
  /** 編集するアイテム */
  item: Item;
  onClose: () => void;
  onSubmit: (input: ItemEditInput) => void;
};

const textFields = [
  ['name', 'アイテム名'],
  ['material', '素材'],
  ['brand', 'ブランド'],
] as const;

/**
 * アイテムの編集ダイアログのコンポーネントです（追加はアイテム登録フローで行います）。
 *
 * @param props - 開いているか・アイテム・閉じるときと保存するときの処理
 * @returns 描画する要素
 */
export function ItemFormDialog({ visible, item, onClose, onSubmit }: ItemFormDialogProps) {
  const form = useItemForm(visible, item);

  return (
    <Dialog
      visible={visible}
      title="アイテムを編集"
      onClose={onClose}
      submit={{
        label: '保存する',
        onPress: () => onSubmit(form.toEditInput()),
        disabled: !form.canSubmit,
        network: true,
      }}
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
              購入価格
            </AppText>
            <TextInput
              value={form.input.purchasePrice}
              onChangeText={form.setPurchasePrice}
              keyboardType="number-pad"
              maxLength={8}
              accessibilityLabel="購入価格（円）"
              placeholder="例: 10000（円）"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </View>
          <View style={styles.field}>
            <AppText size="sm" style={styles.label}>
              購入日
            </AppText>
            <TextInput
              value={form.input.purchaseDate}
              onChangeText={(value) => form.setField('purchaseDate', value)}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              accessibilityLabel="購入日（年/月/日）"
              accessibilityHint={form.dateError ? '日付を正しく入力してください' : undefined}
              placeholder="例: 2026/03/01"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, form.dateError && styles.inputError]}
            />
          </View>
          {form.dateError && (
            <AppText size="xs" color={colors.danger} style={styles.error} accessibilityLiveRegion="polite">
              購入日は「2026/03/01」の形で、今日までの日付を入力してください。
            </AppText>
          )}
          <View style={[styles.field, styles.chipField]}>
            <AppText size="sm" style={[styles.label, styles.chipLabel]}>
              カテゴリー
            </AppText>
            <View style={styles.categories} accessibilityRole="radiogroup" accessibilityLabel="カテゴリー">
              {form.categories.map((category) => (
                <ToggleChip
                  key={category}
                  label={Category.label(category)}
                  selected={form.input.category === category}
                  onPress={() => form.setField('category', category)}
                  role="radio"
                  style={styles.category}
                />
              ))}
            </View>
          </View>
          <View style={[styles.field, styles.chipField]}>
            <AppText size="sm" style={[styles.label, styles.chipLabel]}>
              カラー
            </AppText>
            <View style={styles.categories} accessibilityRole="radiogroup" accessibilityLabel="カラー">
              {form.colors.map((color) => (
                <ToggleChip
                  key={color}
                  label={Color.label(color)}
                  selected={form.input.color === color}
                  onPress={() => form.setField('color', color)}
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
  // 選択肢が複数行になっても、項目名を 1 行目の選択肢の高さに揃える
  chipField: {
    alignItems: 'flex-start',
  },
  chipLabel: {
    paddingTop: 12,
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
  inputError: {
    borderColor: colors.danger,
  },
  error: {
    marginLeft: 91,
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
