/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { Category } from '@cloop/shared';

/** 一覧の 1 件（GET /items）。 */
export type ItemSummary = components['schemas']['ItemSummary'];

/** アイテムの詳細（GET /items/{id}）。 */
export type ItemDetail = components['schemas']['Item'];

/** アイテムの属性（編集で送る項目）。 */
export type ItemAttributes = components['schemas']['ItemAttributes'];

/** 紐付けた商品情報。 */
export type ItemProduct = NonNullable<ItemDetail['product']>;

/** クローゼットの絞り込み。 */
export type ClosetFilter = {
  /** キーワード（空なら絞り込まない、アイテム名・ブランド・素材・メモの部分一致）。 */
  keyword: string;
  /** カテゴリー（null ならすべて）。 */
  category: Category | null;
  /** お気に入りだけか。 */
  favoriteOnly: boolean;
};

/** 絞り込みなし。 */
export const NO_FILTER: ClosetFilter = { keyword: '', category: null, favoriteOnly: false };

/**
 * 絞り込んでいるかを判定します（空の表示の文言を変えるため）。
 *
 * @param filter - 絞り込み
 * @returns 絞り込んでいれば true
 */
export const isFiltered = (filter: ClosetFilter): boolean =>
  filter.keyword.trim() !== '' || filter.category !== null || filter.favoriteOnly;

/** 選んだアイテム（コーディネート提案の着用したい・避けたいアイテムなど）。 */
export type PickedItem = Pick<ItemSummary, 'id' | 'name' | 'category' | 'image_url'>;
