/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { ErrorDescription, FieldError } from '@cloop/api';
import { useState } from 'react';

import { Button, Dialog } from '@/shared/components';

import type { ActionResult } from '../hooks/useItemDetail';
import {
  type Item,
  type ItemAttributes,
  type ItemForm,
  toItemAttributes,
  toItemForm,
  validateItemAttributes,
} from '../types';
import { ItemFields } from './ItemFields';

type ItemEditDialogProps = {
  open: boolean;
  item: Item;
  busy: boolean;
  onSave: (attributes: ItemAttributes) => Promise<ActionResult>;
  /** 最新の内容を読み込み直す（ほかの操作で変わっていたとき）。 */
  onReload: () => Promise<void>;
  onClose: () => void;
};

/**
 * アイテムの編集のダイアログのコンポーネントです（#41）。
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

  /** 入力を確かめて保存し、保存できたらダイアログを閉じます。 */
  const submit = async () => {
    const attributes = toItemAttributes(form);
    const errors = validateItemAttributes(attributes);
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
        <ItemFields form={form} fieldErrors={fieldErrors} disabled={busy} onChange={setForm} />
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
