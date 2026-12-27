/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ErrorDescription, type FieldError, fieldErrorMessageOf } from '@cloop/api';
import { Category, Color, Thickness } from '@cloop/shared';
import { useState } from 'react';

import {
  type ItemAttributes,
  type ItemDetail,
  type ItemForm,
  OTHER_FIELDS,
  toItemAttributes,
  toItemForm,
  validateItemAttributes,
} from '../types';
import type { ActionResult } from './useItemDetail';

/** 購入日の入力の誤りの案内。 */
export const PURCHASE_DATE_ERROR = '購入日は「2026/03/01」の形で、今日までの日付を入力してください。';

/**
 * アイテムの編集のダイアログのロジックです。開いたときにアイテムの値を入れ、保存の前に形式を確かめます。
 *
 * @param visible - 開いているか
 * @param item - 編集するアイテム
 * @param onSave - 保存する処理（送る属性を受け取る）
 * @returns 入力の状態と操作
 */
export function useItemForm(
  visible: boolean,
  item: ItemDetail,
  onSave: (attributes: ItemAttributes) => Promise<ActionResult>,
) {
  const [form, setForm] = useState<ItemForm>(() => toItemForm(item));
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [saveError, setSaveError] = useState<ErrorDescription | null>(null);
  // 値が入っていれば、その他の項目をはじめから開く
  const [othersOpen, setOthersOpen] = useState(false);

  // 開いたとき・開いたままアイテムが変わったときに、描画の中で入力値を戻す（effect での描画のやり直しを避ける）
  const [source, setSource] = useState({ visible, item });
  if (source.visible !== visible || source.item !== item) {
    setSource({ visible, item });
    if (visible) {
      const next = toItemForm(item);
      setForm(next);
      setErrors([]);
      setSaveError(null);
      setOthersOpen(OTHER_FIELDS.some((field) => next[field] !== ''));
    }
  }

  // 入力を変えたら、その項目のエラーと保存のエラーを消す
  const change = (key: keyof ItemForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => current.filter((error) => error.field !== key));
    setSaveError(null);
  };

  const errorOf = (field: keyof ItemForm): string | null => {
    const error = errors.find((entry) => entry.field === field);
    if (!error) return null;
    // 購入日は、形と範囲のどちらの誤りでも、入力の形を案内する
    return field === 'purchase_date' ? PURCHASE_DATE_ERROR : fieldErrorMessageOf(error.code);
  };

  return {
    form,
    categories: Category.codes,
    colors: Color.codes,
    thicknesses: Thickness.codes,
    setField: (key: keyof ItemForm, value: string) => change(key, value),
    /** 購入価格は数字だけ受け付ける */
    setPurchasePrice: (value: string) => change('purchase_price', value.replace(/\D/g, '')),
    errorOf,
    saveError,
    othersOpen,
    toggleOthers: () => setOthersOpen((open) => !open),
    /** 確かめてから保存する。エラーがあれば送らずに各入力欄の下に出す */
    submit: async () => {
      const attributes = toItemAttributes(form);
      const found = validateItemAttributes(attributes);
      setErrors(found);
      if (found.length > 0) {
        // その他の項目のエラーは、たたんでいても見えるように開く
        if (found.some((error) => (OTHER_FIELDS as readonly string[]).includes(error.field))) setOthersOpen(true);
        return;
      }
      const result = await onSave(attributes as ItemAttributes);
      if (!result.ok) setSaveError(result.error);
    },
  };
}
