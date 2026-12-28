/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Color, Thickness } from '@cloop/shared';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Icon, ToggleChip } from '@/shared/components';
import { colors, fontFamily, fontSize, radius, spacing } from '@/shared/theme';

import type { ItemForm } from '../types';

type ItemFieldsProps = {
  /** 入力欄の値 */
  form: ItemForm;
  /** 入力を変えたときの処理 */
  onChange: (key: keyof ItemForm, value: string) => void;
  /** 項目のエラー（無ければ null） */
  errorOf: (key: keyof ItemForm) => string | null;
  /** その他の項目を開いているか */
  othersOpen: boolean;
  onToggleOthers: () => void;
  /** 保存・登録の途中なら true（入力できなくする） */
  disabled?: boolean;
};

/**
 * アイテムの属性の入力欄のコンポーネントです（アイテムの編集・登録の情報の確認で使います）。
 * 柄・素材・生地の厚さ・サイズ・購入ショップ・メモは「その他の項目」としてたたんで出します（#41）。
 *
 * @param props - 入力欄の値・変えたときの処理・エラー・その他の項目の開閉・入力できなくするか
 * @returns 描画する要素
 */
export function ItemFields({ form, onChange, errorOf, othersOpen, onToggleOthers, disabled = false }: ItemFieldsProps) {
  /**
   * 文字の入力欄を作ります。
   *
   * @param key - 項目
   * @param label - 項目名
   * @param props - 入力欄に渡す、ほかの設定
   * @returns 入力欄
   */
  const field = (key: keyof ItemForm, label: string, props: Partial<ComponentProps<typeof TextInput>> = {}) => (
    <TextField
      key={key}
      label={label}
      value={form[key]}
      onChangeText={(value) => onChange(key, value)}
      error={errorOf(key)}
      editable={!disabled}
      {...props}
    />
  );

  return (
    <View style={styles.fields}>
      {field('name', 'アイテム名', { maxLength: 100, placeholder: '必須（入力すると保存できます）' })}
      <ChipField
        label="カテゴリー"
        options={Category.codes.map((code) => [code, Category.label(code)])}
        value={form.category}
        onSelect={(value) => onChange('category', value)}
        error={errorOf('category')}
        disabled={disabled}
      />
      <ChipField
        label="カラー"
        options={Color.codes.map((code) => [code, Color.label(code)])}
        value={form.color}
        // 選んでいるカラーをもう一度押すと、未設定に戻す
        onSelect={(value) => onChange('color', form.color === value ? '' : value)}
        error={errorOf('color')}
        disabled={disabled}
      />
      {field('brand', 'ブランド', { maxLength: 100 })}
      <TextField
        label="購入価格"
        accessibilityLabel="購入価格（円）"
        value={form.purchase_price}
        onChangeText={(value) => onChange('purchase_price', value.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={7}
        placeholder="例: 10000（円）"
        error={errorOf('purchase_price')}
        editable={!disabled}
      />
      {field('purchase_date', '購入日', {
        accessibilityLabel: '購入日（年/月/日）',
        keyboardType: 'numbers-and-punctuation',
        maxLength: 10,
        placeholder: '例: 2026/03/01',
      })}
      <Pressable
        onPress={onToggleOthers}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ expanded: othersOpen, disabled }}
        accessibilityLabel="その他の項目"
        style={({ pressed }) => [styles.others, pressed && styles.pressed]}
      >
        <AppText size="sm" weight="bold">
          その他の項目
        </AppText>
        <Icon name={othersOpen ? 'down' : 'right'} size={18} />
      </Pressable>
      {othersOpen && (
        <>
          {field('pattern', '柄', { maxLength: 50 })}
          {field('material', '素材', { maxLength: 100 })}
          <ChipField
            label="生地の厚さ"
            options={Thickness.codes.map((code) => [code, Thickness.label(code)])}
            value={form.thickness}
            onSelect={(value) => onChange('thickness', form.thickness === value ? '' : value)}
            error={errorOf('thickness')}
            disabled={disabled}
          />
          {field('size', 'サイズ', { maxLength: 20 })}
          {field('purchase_shop', '購入ショップ', { maxLength: 100 })}
          {field('memo', 'メモ', { maxLength: 1000, multiline: true, style: [styles.input, styles.multiline] })}
        </>
      )}
    </View>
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
