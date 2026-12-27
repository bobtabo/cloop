/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Color, Thickness } from '@cloop/shared';

import type { Item, ItemAttributes } from './item';

/** 編集の入力欄の値（入力欄はすべて文字で持ち、送るときに変換します）。 */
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

/** 「その他の項目」としてたたんで出す項目（#41）。 */
export const OTHER_FIELDS = ['pattern', 'material', 'thickness', 'size', 'purchase_shop', 'memo'] as const;

/**
 * アイテムの値から、編集の入力欄の値を作ります。
 *
 * @param item - アイテム
 * @returns 入力欄の値
 */
export function toItemForm(item: Item): ItemForm {
  const text = (value: string | number | null | undefined) =>
    value === null || value === undefined ? '' : String(value);
  return {
    name: item.name,
    category: item.category,
    color: text(item.color),
    brand: text(item.brand),
    purchase_price: text(item.purchase_price),
    purchase_date: text(item.purchase_date),
    pattern: text(item.pattern),
    material: text(item.material),
    thickness: text(item.thickness),
    size: text(item.size),
    purchase_shop: text(item.purchase_shop),
    memo: text(item.memo),
  };
}

/**
 * 入力欄の値を、送るアイテムの属性にします。空の項目は未設定（null）にします。
 *
 * 形が正しくない値（数でない購入価格など）はそのまま渡し、形式の検証でエラーにします。
 *
 * @param form - 入力欄の値
 * @returns アイテムの属性（形式の検証の前）
 */
export function toItemAttributes(form: ItemForm): Record<keyof ItemAttributes, unknown> {
  const optional = (value: string) => (value.trim() === '' ? null : value.trim());
  const price = form.purchase_price.trim();
  return {
    name: form.name.trim(),
    category: form.category,
    color: Color.is(form.color) ? form.color : optional(form.color),
    brand: optional(form.brand),
    purchase_price: price === '' ? null : /^\d+$/.test(price) ? Number(price) : price,
    purchase_date: optional(form.purchase_date),
    pattern: optional(form.pattern),
    material: optional(form.material),
    thickness: Thickness.is(form.thickness) ? form.thickness : optional(form.thickness),
    size: optional(form.size),
    purchase_shop: optional(form.purchase_shop),
    // メモは改行を残す（前後の空白だけを除く）
    memo: optional(form.memo),
  };
}
