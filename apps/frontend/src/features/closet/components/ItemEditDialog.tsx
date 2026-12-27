/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ErrorDescription, type FieldError, fieldErrorMessageOf, validateSchema } from '@cloop/api';
import { Category, Color, Thickness, today } from '@cloop/shared';
import { useId, useState, type ReactNode } from 'react';

import { Button, Dialog, TextField } from '@/shared/components';

import type { ActionResult } from '../hooks/useItemDetail';
import { type Item, type ItemAttributes, type ItemForm, OTHER_FIELDS, toItemAttributes, toItemForm } from '../types';

type ItemEditDialogProps = {
  open: boolean;
  item: Item;
  busy: boolean;
  onSave: (attributes: ItemAttributes) => Promise<ActionResult>;
  /** 最新の内容を読み込み直す（ほかの操作で変わっていたとき）。 */
  onReload: () => Promise<void>;
  onClose: () => void;
};

const selectClass =
  'min-h-[46px] w-full rounded-md border border-border-control bg-input-background px-3 text-lg disabled:bg-surface-muted';

/**
 * 入力欄の値を確かめます（形式は共通の検証、購入日は今日以前か）。
 *
 * @param attributes - 送る属性
 * @returns 項目ごとのエラー
 */
function validate(attributes: Record<string, unknown>): FieldError[] {
  const result = validateSchema<ItemAttributes>('ItemAttributes', attributes);
  const errors = result.ok ? [] : [...result.errors];
  const date = attributes.purchase_date;
  if (typeof date === 'string' && date > today() && !errors.some((error) => error.field === 'purchase_date')) {
    errors.push({ field: 'purchase_date', code: 'out_of_range' });
  }
  return errors;
}

/**
 * アイテムの編集のダイアログのコンポーネントです（#41）。
 *
 * 柄・素材・生地の厚さ・サイズ・購入ショップ・メモは「その他の項目」としてたたんで出します。
 * 保存の前に形式を確かめ、エラーは各入力欄の下に出します。
 *
 * @param props - 開いているか・アイテム・保存中か・保存と読み込み直しと閉じる処理
 * @returns 描画する要素
 */
export function ItemEditDialog({ open, item, busy, onSave, onReload, onClose }: ItemEditDialogProps) {
  const [form, setForm] = useState<ItemForm>(() => toItemForm(item));
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [error, setError] = useState<ErrorDescription | null>(null);
  const [reloading, setReloading] = useState(false);

  const errorOf = (field: keyof ItemForm) => {
    const found = fieldErrors.find((value) => value.field === field);
    return found ? fieldErrorMessageOf(found.code) : undefined;
  };
  const text = (field: keyof ItemForm) => ({
    value: form[field],
    error: errorOf(field),
    disabled: busy,
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [field]: event.target.value }),
  });
  const otherHasError = fieldErrors.some((value) => (OTHER_FIELDS as readonly string[]).includes(value.field));

  const submit = async () => {
    const attributes = toItemAttributes(form);
    const errors = validate(attributes);
    setFieldErrors(errors);
    setError(null);
    if (errors.length > 0) return;
    const result = await onSave(attributes as ItemAttributes);
    if (result.ok) onClose();
    else setError(result.error);
  };

  return (
    // 保存しているあいだは閉じない（失敗したときのエラーを出せるように）
    <Dialog open={open} title="アイテムの編集" onClose={busy ? () => undefined : onClose}>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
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
        {error && (
          <p role="alert" className="text-sm font-bold text-danger">
            {error.message}
          </p>
        )}
        {error?.action === 'reload' && (
          <Button
            label="最新の内容を読み込む"
            icon="refresh"
            busy={reloading}
            onClick={() => {
              setReloading(true);
              void onReload().finally(() => setReloading(false));
            }}
          />
        )}
        <Button type="submit" label="保存する" variant="primary" submit busy={busy} />
      </form>
    </Dialog>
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
        className={selectClass}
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
