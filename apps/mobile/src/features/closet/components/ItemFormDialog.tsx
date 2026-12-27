/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Color, Thickness } from '@cloop/shared';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Dialog, Icon, PillButton, ToggleChip } from '@/shared/components';
import { colors, fontFamily, fontSize, radius, spacing } from '@/shared/theme';

import type { ActionResult } from '../hooks/useItemDetail';
import { useItemForm } from '../hooks/useItemForm';
import type { ItemAttributes, ItemDetail, ItemForm } from '../types';

type ItemFormDialogProps = {
  visible: boolean;
  /** 編集するアイテム */
  item: ItemDetail;
  /** 保存の途中なら true */
  busy: boolean;
  onClose: () => void;
  /** 保存する処理（成功したら呼び出し元がダイアログを閉じる） */
  onSave: (attributes: ItemAttributes) => Promise<ActionResult>;
  /** 最新の内容を読み込む処理（保存が競合したとき） */
  onReload: () => void;
};

/**
 * アイテムの編集ダイアログのコンポーネントです（追加はアイテム登録フローで行います）。
 * 柄・素材・生地の厚さ・サイズ・購入ショップ・メモは「その他の項目」としてたたんで出します（#41）。
 *
 * @param props - 開いているか・アイテム・保存中か・閉じるときと保存するときの処理
 * @returns 描画する要素
 */
export function ItemFormDialog({ visible, item, busy, onClose, onSave, onReload }: ItemFormDialogProps) {
  const form = useItemForm(visible, item, onSave);
  const field = (key: keyof ItemForm, label: string, props: Partial<ComponentProps<typeof TextInput>> = {}) => (
    <TextField
      key={key}
      label={label}
      value={form.form[key]}
      onChangeText={(value) => form.setField(key, value)}
      error={form.errorOf(key)}
      editable={!busy}
      {...props}
    />
  );

  return (
    <Dialog
      visible={visible}
      title="アイテムを編集"
      onClose={onClose}
      submit={{
        label: '保存する',
        onPress: () => void form.submit(),
        disabled: form.form.name.trim() === '',
        busy,
        network: true,
      }}
    >
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.fields}>
          {field('name', 'アイテム名', { maxLength: 100, placeholder: '必須（入力すると保存できます）' })}
          <ChipField
            label="カテゴリー"
            options={form.categories.map((code) => [code, Category.label(code)])}
            value={form.form.category}
            onSelect={(value) => form.setField('category', value)}
            error={form.errorOf('category')}
            disabled={busy}
          />
          <ChipField
            label="カラー"
            options={form.colors.map((code) => [code, Color.label(code)])}
            value={form.form.color}
            // 選んでいるカラーをもう一度押すと、未設定に戻す
            onSelect={(value) => form.setField('color', form.form.color === value ? '' : value)}
            error={form.errorOf('color')}
            disabled={busy}
          />
          {field('brand', 'ブランド', { maxLength: 100 })}
          <TextField
            label="購入価格"
            accessibilityLabel="購入価格（円）"
            value={form.form.purchase_price}
            onChangeText={form.setPurchasePrice}
            keyboardType="number-pad"
            maxLength={7}
            placeholder="例: 10000（円）"
            error={form.errorOf('purchase_price')}
            editable={!busy}
          />
          {field('purchase_date', '購入日', {
            accessibilityLabel: '購入日（年/月/日）',
            keyboardType: 'numbers-and-punctuation',
            maxLength: 10,
            placeholder: '例: 2026/03/01',
          })}
          <Pressable
            onPress={form.toggleOthers}
            disabled={busy}
            accessibilityRole="button"
            accessibilityState={{ expanded: form.othersOpen, disabled: busy }}
            accessibilityLabel="その他の項目"
            style={({ pressed }) => [styles.others, pressed && styles.pressed]}
          >
            <AppText size="sm" weight="bold">
              その他の項目
            </AppText>
            <Icon name={form.othersOpen ? 'down' : 'right'} size={18} />
          </Pressable>
          {form.othersOpen && (
            <>
              {field('pattern', '柄', { maxLength: 50 })}
              {field('material', '素材', { maxLength: 100 })}
              <ChipField
                label="生地の厚さ"
                options={form.thicknesses.map((code) => [code, Thickness.label(code)])}
                value={form.form.thickness}
                onSelect={(value) => form.setField('thickness', form.form.thickness === value ? '' : value)}
                error={form.errorOf('thickness')}
                disabled={busy}
              />
              {field('size', 'サイズ', { maxLength: 20 })}
              {field('purchase_shop', '購入ショップ', { maxLength: 100 })}
              {field('memo', 'メモ', { maxLength: 1000, multiline: true, style: [styles.input, styles.multiline] })}
            </>
          )}
          {form.saveError && (
            <View style={styles.saveError}>
              <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert">
                {form.saveError.message}
              </AppText>
              {form.saveError.action === 'reload' && (
                // 読み込み直すと、入力欄も最新の内容に戻る
                <PillButton label="最新の内容を読み込む" icon="refresh" onPress={onReload} disabled={busy} submit />
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </Dialog>
  );
}

type TextFieldProps = ComponentProps<typeof TextInput> & {
  label: string;
  /** 入力欄の下に出すエラー */
  error: string | null;
};

/**
 * 項目名付きの入力欄のコンポーネントです。
 *
 * @param props - 項目名・エラー・TextInput の props
 * @returns 描画する要素
 */
function TextField({ label, error, style, accessibilityLabel, ...props }: TextFieldProps) {
  return (
    <>
      <View style={[styles.field, props.multiline && styles.chipField]}>
        <AppText size="sm" style={[styles.label, props.multiline && styles.chipLabel]}>
          {label}
        </AppText>
        <TextInput
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={error ?? undefined}
          placeholderTextColor={colors.textMuted}
          style={[style ?? styles.input, error !== null && styles.inputError]}
          {...props}
        />
      </View>
      {error && (
        <AppText size="xs" color={colors.danger} style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </>
  );
}

type ChipFieldProps = {
  label: string;
  /** 値とラベルの組 */
  options: (readonly [string, string])[];
  value: string;
  onSelect: (value: string) => void;
  error: string | null;
  disabled?: boolean;
};

/**
 * 項目名付きの、1 つ選ぶ選択肢のコンポーネントです。
 *
 * @param props - 項目名・選択肢・値・選んだときの処理・エラー
 * @returns 描画する要素
 */
function ChipField({ label, options, value, onSelect, error, disabled }: ChipFieldProps) {
  return (
    <>
      <View style={[styles.field, styles.chipField]}>
        <AppText size="sm" style={[styles.label, styles.chipLabel]}>
          {label}
        </AppText>
        <View style={styles.categories} accessibilityRole="radiogroup" accessibilityLabel={label}>
          {options.map(([code, name]) => (
            <ToggleChip
              key={code}
              label={name}
              selected={value === code}
              onPress={() => onSelect(code)}
              disabled={disabled}
              role="radio"
              style={styles.category}
            />
          ))}
        </View>
      </View>
      {error && (
        <AppText size="xs" color={colors.danger} style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </>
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
  multiline: {
    minHeight: 88,
    paddingVertical: spacing.sm,
    textAlignVertical: 'top',
  },
  others: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginTop: spacing.xs,
  },
  pressed: {
    opacity: 0.8,
  },
  saveError: {
    gap: spacing.sm,
    marginTop: spacing.sm,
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
