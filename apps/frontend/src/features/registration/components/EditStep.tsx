/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ErrorDescription, FieldError } from '@cloop/api';

import { type ItemForm, ItemFields } from '@/features/closet';
import { Button, Panel } from '@/shared/components';

import type { DetectedItem } from '../types';

type EditStepProps = {
  /** 登録対象（forms と同じ順）。 */
  items: readonly DetectedItem[];
  forms: readonly ItemForm[];
  fieldErrors: readonly (readonly FieldError[])[];
  busy: boolean;
  error: ErrorDescription | null;
  onChange: (index: number, form: ItemForm) => void;
  onRegister: () => void;
};

/**
 * 情報の確認・編集のコンポーネントです。
 * AI が判定した属性を確かめて直し、まとめて登録します（#41）。
 *
 * @param props - 登録対象・入力欄の値・エラー・登録中か・変える処理と登録する処理
 * @returns 描画する要素
 */
export function EditStep({ items, forms, fieldErrors, busy, error, onChange, onRegister }: EditStepProps) {
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onRegister();
      }}
    >
      <p className="mb-3 text-md">AI が判定した内容を確かめて、必要なら直してください。</p>
      {forms.map((form, index) => (
        <Panel key={index} title={`アイテム ${index + 1}`} icon="shirt">
          <div className="flex flex-col gap-3 pb-3">
            {items[index]?.image_urls && items[index].image_urls.length > 0 && (
              <ul aria-label={`アイテム ${index + 1} の画像`} className="flex gap-2 overflow-x-auto">
                {items[index].image_urls.map((url, position) => (
                  <li key={url} className="shrink-0">
                    <img
                      src={url}
                      alt={`アイテム ${index + 1} の画像（${position + 1} 枚目）`}
                      className="size-20 rounded-md bg-photo-background object-cover"
                    />
                  </li>
                ))}
              </ul>
            )}
            <ItemFields
              form={form}
              fieldErrors={fieldErrors[index] ?? []}
              disabled={busy}
              onChange={(next) => onChange(index, next)}
            />
          </div>
        </Panel>
      ))}
      {error && (
        <p role="alert" className="mb-3 text-sm font-bold text-danger">
          {error.message}
        </p>
      )}
      <Button type="submit" label={`${forms.length} 件を登録する`} variant="primary" size="lg" submit busy={busy} />
    </form>
  );
}
