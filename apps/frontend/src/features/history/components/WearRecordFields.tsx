/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type FieldError, fieldErrorMessageOf } from '@cloop/api';
import { Category, Region, Scene } from '@cloop/shared';

import { useId, useState } from 'react';

import { ItemPickerDialog, type PickedItem } from '@/features/closet';
import { Button, IconButton, ItemThumb, TextField } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { MAX_WORN_ITEMS, type WearForm } from '../types';

const selectClass = 'min-h-[46px] w-full rounded-md border bg-input-background px-3 text-lg disabled:bg-surface-muted';

type WearRecordFieldsProps = {
  form: WearForm;
  today: string;
  fieldErrors: readonly FieldError[];
  disabled?: boolean;
  onChange: (form: WearForm) => void;
};

/**
 * 項目のエラーから、その項目に出す文言を返します。
 *
 * @param fieldErrors - 項目のエラー
 * @param field - 項目名
 * @returns 出す文言（エラーがなければ undefined）
 */
function errorMessageOf(fieldErrors: WearRecordFieldsProps['fieldErrors'], field: string) {
  const error = fieldErrors.find((value) => value.field === field || value.field.startsWith(`${field}[`));
  if (!error) return undefined;
  if (field === 'worn_on' && error.code === 'out_of_range') return '今日以前の日付を選んでください。';
  if (field === 'item_ids' && error.code === 'required') return 'アイテムを 1 つ以上選んでください。';
  return fieldErrorMessageOf(error.code);
}

/**
 * 着用情報（着用日・活動地域・シーン・着用したアイテム）の入力欄のコンポーネントです（登録・編集で使う）。
 *
 * @param props - 入力の値・今日の日付・項目のエラー・押せないか・変える処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WearRecordFields({ form, today, fieldErrors, disabled, onChange }: WearRecordFieldsProps) {
  const [picking, setPicking] = useState(false);
  /**
   * 項目のエラーの文言を返します。
   *
   * @param field - 項目
   * @returns エラーの文言（なければ undefined）
   */
  const errorOf = (field: string) => errorMessageOf(fieldErrors, field);
  const regionError = errorOf('region');
  const regionErrorId = useId();
  const itemsError = errorOf('item_ids');
  /**
   * 着用したアイテムを、選ぶ・外すを切り替えます（上限を超えては選べません）。
   *
   * @param item - アイテム
   */
  const toggle = (item: PickedItem) =>
    onChange({
      ...form,
      items: form.items.some((value) => value.id === item.id)
        ? form.items.filter((value) => value.id !== item.id)
        : form.items.length >= MAX_WORN_ITEMS
          ? form.items
          : [...form.items, item],
    });

  return (
    <fieldset disabled={disabled} className="flex flex-col gap-4">
      <TextField
        label="着用日"
        type="date"
        required
        max={today}
        value={form.wornOn}
        error={errorOf('worn_on')}
        onChange={(event) => onChange({ ...form, wornOn: event.target.value })}
      />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-bold">活動地域</span>
        <select
          className={cx(selectClass, regionError ? 'border-danger' : 'border-border-control')}
          value={form.region ?? ''}
          required
          aria-invalid={regionError ? true : undefined}
          aria-describedby={regionError ? regionErrorId : undefined}
          onChange={(event) => onChange({ ...form, region: (event.target.value || null) as Region | null })}
        >
          {!form.region && <option value="">選んでください</option>}
          {Region.items.map((item) => (
            <option key={item.code} value={item.code}>
              {item.label}
            </option>
          ))}
        </select>
        {regionError && (
          <span id={regionErrorId} className="text-sm font-bold text-danger">
            {regionError}
          </span>
        )}
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-bold">着用シーン（任意）</span>
        <select
          className={cx(selectClass, 'border-border-control')}
          value={form.scene ?? ''}
          onChange={(event) => onChange({ ...form, scene: (event.target.value || null) as Scene | null })}
        >
          <option value="">指定しない</option>
          {Scene.items.map((item) => (
            <option key={item.code} value={item.code}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <section aria-label="着用したアイテム" className="flex flex-col gap-1.5">
        <h2 className="text-sm font-bold">着用したアイテム</h2>
        {form.items.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {form.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2 rounded-md border border-border-soft bg-surface px-2 py-1"
              >
                <ItemThumb imageUrl={item.image_url} className="size-10" />
                <span className="flex flex-1 flex-col">
                  <span className="text-xs text-text-muted">{Category.label(item.category)}</span>
                  <span className="font-bold">{item.name}</span>
                </span>
                <IconButton icon="close" label={`${item.name}を外す`} onClick={() => toggle(item)} />
              </li>
            ))}
          </ul>
        )}
        {itemsError && <p className="text-sm font-bold text-danger">{itemsError}</p>}
        <Button label="アイテムを選ぶ" icon="plus" onClick={() => setPicking(true)} />
      </section>
      <ItemPickerDialog
        open={picking}
        title="着用したアイテム"
        selected={form.items}
        max={MAX_WORN_ITEMS}
        onToggle={toggle}
        onClose={() => setPicking(false)}
      />
    </fieldset>
  );
}
