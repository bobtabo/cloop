/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Region, Scene } from '@cloop/shared';

import type { PickedItem } from '@/features/closet';

import type { WearRecord } from './wear-record';

/** 着用情報の入力（登録・編集）。 */
export type WearForm = { wornOn: string; region: Region | null; scene: Scene | null; items: PickedItem[] };

/**
 * 着用履歴から、着用情報の入力を作ります（編集のはじめの値）。
 * 削除済みのアイテムも、そのまま残します。
 *
 * @param record - 着用履歴
 * @returns 着用情報の入力
 */
export const toWearForm = (record: WearRecord): WearForm => ({
  wornOn: record.worn_on,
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
  worn_on: form.wornOn,
  region: form.region,
  scene: form.scene,
  item_ids: form.items.map((item) => item.id),
});
