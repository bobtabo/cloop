/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category } from '@cloop/shared';

/** クローゼットの絞り込み。 */
export type ClosetFilter = {
  /** キーワード（空なら絞り込まない）。 */
  keyword: string;
  /** カテゴリー（空ならすべて）。 */
  categories: readonly Category[];
  /** お気に入りだけか。 */
  favoriteOnly: boolean;
};

/** 絞り込みなし。 */
export const NO_FILTER: ClosetFilter = { keyword: '', categories: [], favoriteOnly: false };

/**
 * 絞り込んでいるかを判定します（空の表示の文言を変えるため）。
 *
 * @param filter - 絞り込み
 * @returns 絞り込んでいれば true
 */
export const isFiltered = (filter: ClosetFilter): boolean =>
  filter.keyword.trim() !== '' || filter.categories.length > 0 || filter.favoriteOnly;
