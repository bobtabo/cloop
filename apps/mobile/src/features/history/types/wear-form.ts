/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type FieldError, validateSchema } from '@cloop/api';
import { compareDates, formatSlashDate, parseSlashDate } from '@cloop/shared';

import type { PickedItem } from '@/features/closet';

import type { RegionCode, WearRecord, WearScene } from './wear-record';

/**
 * 着用情報の入力（登録・編集）。
 * 着用日は「2026/12/01」の形の文字です。
 */
export type WearForm = { wornOn: string; region: RegionCode | null; scene: WearScene | null; items: PickedItem[] };

/** 着用日の入力の誤りの文言。 */
export const WORN_ON_ERROR = '着用日は「2026/12/01」の形で、今日までの日付を入力してください。';

/**
 * 着用履歴から、着用情報の入力を作ります（編集のはじめの値）。
 * 削除済みのアイテムも、そのまま残します。
 *
 * @param record - 着用履歴
 * @returns 着用情報の入力
 */
export const toWearForm = (record: WearRecord): WearForm => ({
  wornOn: formatSlashDate(record.worn_on),
  region: record.region,
  scene: record.scene ?? null,
  items: record.items.map((item) => ({
    id: item.item_id,
    name: item.item_name,
    category: item.item_category,
    image_url: item.image_url ?? null,
  })),
});

/**
 * 着用情報の入力から、API に送る着用情報を作ります。
 *
 * @param form - 着用情報の入力
 * @returns 着用日・活動地域・シーン・アイテムの ID
 */
export const toWearInput = (form: WearForm) => ({
  worn_on: parseSlashDate(form.wornOn.trim()) ?? form.wornOn.trim(),
  region: form.region,
  scene: form.scene,
  item_ids: form.items.map((item) => item.id),
});

/**
 * 着用情報の入力を確かめます（形式に加え、着用日は今日以前・活動地域とアイテムは必須）。
 *
 * @param form - 着用情報の入力
 * @param today - 今日の日付（YYYY-MM-DD）
 * @returns 項目のエラー（なければ空）
 */
export function validateWearForm(form: WearForm, today: string): FieldError[] {
  const errors: FieldError[] = [];
  const wornOn = parseSlashDate(form.wornOn.trim());
  if (form.wornOn.trim() === '') errors.push({ field: 'worn_on', code: 'required' });
  else if (!wornOn || compareDates(wornOn, today) > 0) errors.push({ field: 'worn_on', code: 'out_of_range' });
  if (!form.region) errors.push({ field: 'region', code: 'required' });
  if (form.items.length === 0) errors.push({ field: 'item_ids', code: 'required' });
  if (errors.length > 0) return errors;
  const checked = validateSchema('WearRecordInput', toWearInput(form));
  return checked.ok ? [] : checked.errors;
}
