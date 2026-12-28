/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type FieldError, fieldErrorMessageOf, validateSchema } from '@cloop/api';
import { Color, formatSlashDate, isDateString, parseSlashDate, Thickness, today } from '@cloop/shared';

import type { ItemAttributes } from './api-item';

/**
 * 編集の入力欄の値（入力欄はすべて文字で持ち、送るときに変換します）。
 * 購入日は「2026/03/01」の形。
 */
export type ItemForm = {
  name: string;
  category: string;
  color: string;
  brand: string;
  purchase_price: string;
  purchase_date: string;
  pattern: string;
  material: string;
  thickness: string;
  size: string;
  purchase_shop: string;
  memo: string;
};

/** 購入日の入力の誤りの案内。 */
export const PURCHASE_DATE_ERROR = '購入日は「2026/03/01」の形で、今日までの日付を入力してください。';

/** 「その他の項目」としてたたんで出す項目（#41）。 */
export const OTHER_FIELDS = ['pattern', 'material', 'thickness', 'size', 'purchase_shop', 'memo'] as const;

/**
 * 登録済みのアイテムの属性から、入力欄の値を作ります。
 *
 * @param item - アイテムの属性
 * @returns 入力欄の値
 */
export function toItemForm(item: ItemAttributes): ItemForm {
  /**
   * 値を、入力欄の文字にします（値がなければ空）。
   *
   * @param value - 値
   * @returns 入力欄の文字
   */
  const text = (value: string | number | null | undefined) =>
    value === null || value === undefined ? '' : String(value);
  return {
    name: item.name,
    category: item.category,
    color: text(item.color),
    brand: text(item.brand),
    purchase_price: text(item.purchase_price),
    purchase_date: item.purchase_date && isDateString(item.purchase_date) ? formatSlashDate(item.purchase_date) : '',
    pattern: text(item.pattern),
    material: text(item.material),
    thickness: text(item.thickness),
    size: text(item.size),
    purchase_shop: text(item.purchase_shop),
    memo: text(item.memo),
  };
}

/**
 * 入力欄の値を、送るアイテムの属性にします。
 * 空の項目は未設定（null）にします。
 * 形が正しくない値（数でない購入価格・日付でない購入日など）はそのまま渡し、形式の検証でエラーにします。
 *
 * @param form - 入力欄の値
 * @returns アイテムの属性（形式の検証の前）
 */
export function toItemAttributes(form: ItemForm): Record<keyof ItemAttributes, unknown> {
  /**
   * 入力の前後の空白を除き、空なら null にします。
   *
   * @param value - 入力
   * @returns 送る値
   */
  const optional = (value: string) => (value.trim() === '' ? null : value.trim());
  const price = form.purchase_price.trim();
  const date = form.purchase_date.trim();
  return {
    name: form.name.trim(),
    category: form.category,
    color: Color.is(form.color) ? form.color : optional(form.color),
    brand: optional(form.brand),
    purchase_price: price === '' ? null : /^\d+$/.test(price) ? Number(price) : price,
    purchase_date: date === '' ? null : (parseSlashDate(date) ?? date),
    pattern: optional(form.pattern),
    material: optional(form.material),
    thickness: Thickness.is(form.thickness) ? form.thickness : optional(form.thickness),
    size: optional(form.size),
    purchase_shop: optional(form.purchase_shop),
    // メモは改行を残す（前後の空白だけを除く）
    memo: optional(form.memo),
  };
}

/**
 * 送る属性を確かめます（形式は共通の検証、購入日は今日以前か）。
 *
 * @param attributes - 送る属性
 * @returns 項目ごとのエラー
 */
export function validateItemAttributes(attributes: Record<string, unknown>): FieldError[] {
  const result = validateSchema<ItemAttributes>('ItemAttributes', attributes);
  const errors = result.ok ? [] : [...result.errors];
  const date = attributes.purchase_date;
  if (typeof date === 'string' && isDateString(date) && date > today()) {
    if (!errors.some((error) => error.field === 'purchase_date')) {
      errors.push({ field: 'purchase_date', code: 'out_of_range' });
    }
  }
  return errors;
}

/**
 * 項目のエラーの文言を返します。
 * 購入日は、形と範囲のどちらの誤りでも、入力の形を案内します。
 *
 * @param errors - 項目のエラー
 * @param field - 項目
 * @returns 文言（エラーが無ければ null）
 */
export function itemFieldErrorOf(errors: readonly FieldError[], field: keyof ItemForm): string | null {
  const error = errors.find((entry) => entry.field === field);
  if (!error) return null;
  return field === 'purchase_date' ? PURCHASE_DATE_ERROR : fieldErrorMessageOf(error.code);
}
