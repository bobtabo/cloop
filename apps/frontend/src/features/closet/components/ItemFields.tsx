/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type FieldError, fieldErrorMessageOf } from '@cloop/api';
import { Category, Color, Thickness, today } from '@cloop/shared';
import { useId, type ReactNode } from 'react';

import { TextField } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { type ItemForm, OTHER_FIELDS } from '../types';

type ItemFieldsProps = {
  form: ItemForm;
  /** 項目ごとのエラー（field は ItemForm の項目名）。 */
  fieldErrors: readonly FieldError[];
  disabled?: boolean;
  onChange: (form: ItemForm) => void;
};

const selectClass = 'min-h-[46px] w-full rounded-md border bg-input-background px-3 text-lg disabled:bg-surface-muted';

/**
 * アイテムの属性の入力欄のコンポーネントです（編集・登録の情報の確認で使います、#41）。
 * 柄・素材・生地の厚さ・サイズ・購入ショップ・メモは「その他の項目」としてたたんで出し、そこにエラーがあれば開きます。
 *
 * @param props - 入力欄の値・エラー・押せないか・変えたときの処理
 * @returns 描画する要素
 */
export function ItemFields({ form, fieldErrors, disabled: busy, onChange: setForm }: ItemFieldsProps) {
  /**
   * 項目のエラーの文言を返します。
   *
   * @param field - 項目
   * @returns エラーの文言（なければ undefined）
   */
  const errorOf = (field: keyof ItemForm) => {
    const found = fieldErrors.find((value) => value.field === field);
    return found ? fieldErrorMessageOf(found.code) : undefined;
  };
  /**
   * 文字の入力欄に渡す、値・エラー・変える処理を返します。
   *
   * @param field - 項目
   * @returns 入力欄に渡す値
   */
  const text = (field: keyof ItemForm) => ({
    value: form[field],
    error: errorOf(field),
    disabled: busy,
    /**
     * 入力した値で、項目を変えます。
     *
     * @param event - 入力のイベント
     */
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [field]: event.target.value }),
  });
  const otherHasError = fieldErrors.some((value) => (OTHER_FIELDS as readonly string[]).includes(value.field));

  return (
    <>
      <TextField label="アイテム名" required maxLength={100} {...text('name')} />
      <SelectField
        label="カテゴリー"
        required
        value={form.category}
        error={errorOf('category')}
        disabled={busy}
        onChange={(value) => setForm({ ...form, category: value })}
      >
        {Category.items.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="カラー"
        value={form.color}
        error={errorOf('color')}
        disabled={busy}
        onChange={(value) => setForm({ ...form, color: value })}
      >
        <option value="">未設定</option>
        {Color.items.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </SelectField>
      <TextField label="ブランド" maxLength={100} {...text('brand')} />
      <TextField label="購入価格（円）" inputMode="numeric" {...text('purchase_price')} />
      <TextField label="購入日" type="date" max={today()} {...text('purchase_date')} />
      <details open={otherHasError || undefined} className="rounded-md border border-border-soft px-3 py-2">
        <summary className="min-h-[36px] cursor-pointer text-md font-bold">その他の項目</summary>
        <div className="mt-2 flex flex-col gap-3">
          <TextField label="柄" maxLength={50} {...text('pattern')} />
          <TextField label="素材" maxLength={100} {...text('material')} />
          <SelectField
            label="生地の厚さ"
            value={form.thickness}
            error={errorOf('thickness')}
            disabled={busy}
            onChange={(value) => setForm({ ...form, thickness: value })}
          >
            <option value="">未設定</option>
            {Thickness.items.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </SelectField>
          <TextField label="サイズ" maxLength={20} {...text('size')} />
          <TextField label="購入ショップ" maxLength={100} {...text('purchase_shop')} />
          <TextField label="メモ" multiline rows={4} maxLength={1000} {...text('memo')} />
        </div>
      </details>
    </>
  );
}

type SelectFieldProps = {
  label: string;
  value: string;
  required?: boolean;
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  children: ReactNode;
};

/**
 * 見出しとエラー付きの選択欄です。
 *
 * @param props - 見出し・値・エラー・変えたときの処理・選択肢
 * @returns 描画する要素
 */
function SelectField({ label, value, required, error, disabled, onChange, children }: SelectFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <select
        id={id}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cx(selectClass, error ? 'border-danger' : 'border-border-control')}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
