/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Color } from '@cloop/shared';
import { useState } from 'react';

import { daysInMonth, today } from '@/features/history/types/date';

import { itemCategories, type Item, type ItemEditInput, type ItemInput } from '../types';

/** 編集フォームの入力値。購入価格・購入日は入力中の文字のまま持ち、保存時に変換する */
type FormInput = ItemInput & { purchasePrice: string; purchaseDate: string };

/**
 * アイテムを、フォームの入力値にします。
 *
 * @param item - アイテム
 * @returns フォームの入力値
 */
const toInput = (item: Item): FormInput => ({
  name: item.name,
  category: item.category,
  color: item.color,
  material: item.material,
  brand: item.brand,
  purchasePrice: item.purchasePrice === undefined ? '' : String(item.purchasePrice),
  purchaseDate: item.purchaseDate?.replaceAll('-', '/') ?? '',
});

/**
 * 購入日の入力（YYYY/MM/DD）を、YYYY-MM-DD にします。
 *
 * @param value - 購入日の入力
 * @returns 日付。空なら null、日付として正しくなければ undefined
 */
const parsePurchaseDate = (value: string): string | null | undefined => {
  const trimmed = value.trim();
  if (trimmed === '') return null;
  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(trimmed);
  if (!match) return undefined;
  const [year, month, day] = match.slice(1).map(Number);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth({ year, month })) return undefined;
  const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  // 未来の日付は購入日にできない
  return date <= today() ? date : undefined;
};

/**
 * アイテムの編集フォームの入力値を扱います。ダイアログを開くたびに、アイテムの値に戻します。
 *
 * @param visible - ダイアログが開いているか
 * @param item - アイテム
 * @returns 入力値と操作
 */
export function useItemForm(visible: boolean, item: Item) {
  const [input, setInput] = useState<FormInput>(() => toInput(item));

  // 開いたとき・開いたままアイテムが変わったときに、描画の中で入力値を戻す（effect での描画のやり直しを避ける）
  const [source, setSource] = useState({ visible, item });
  if (source.visible !== visible || source.item !== item) {
    setSource({ visible, item });
    if (visible) setInput(toInput(item));
  }

  const purchaseDate = parsePurchaseDate(input.purchaseDate);
  const dateError = purchaseDate === undefined;

  return {
    input,
    categories: itemCategories,
    colors: Color.codes,
    setField: <K extends keyof FormInput>(key: K, value: FormInput[K]) =>
      setInput((current) => ({ ...current, [key]: value })),
    /** 購入価格は数字だけ受け付ける */
    setPurchasePrice: (value: string) =>
      setInput((current) => ({ ...current, purchasePrice: value.replace(/[^0-9]/g, '') })),
    /** 購入日が日付として正しくない（例: 2026/02/30、未来の日付） */
    dateError,
    /** アイテム名は必須。購入日は空か正しい日付 */
    canSubmit: input.name.trim().length > 0 && !dateError,
    /** 保存する値（空の購入価格・購入日は未入力にする） */
    toEditInput: (): ItemEditInput => {
      const { purchasePrice, purchaseDate: _date, ...rest } = input;
      return {
        ...rest,
        purchasePrice: purchasePrice === '' ? undefined : Number(purchasePrice),
        purchaseDate: purchaseDate ?? undefined,
      };
    },
  };
}
