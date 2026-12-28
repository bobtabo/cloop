/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category } from '@cloop/shared';

import type { ItemSort, SortType } from '../../../domain/item/valueobject/item-cursor';

/** 一覧の件数の既定（#31）。 */
export const DEFAULT_ITEM_LIMIT = 10;

/**
 * アイテムの一覧の入力（リクエストから詰め替える、省略した項目は既定値）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemListDto {
  userId = 0;
  keyword: string | null = null;
  categories: readonly Category[] = [];
  /** true ならお気に入りだけ。 */
  isFavorite = false;
  sort: ItemSort = 'created_at';
  sortType: SortType = 'desc';
  limit = DEFAULT_ITEM_LIMIT;
  /** 前のページの応答の next_cursor。 */
  cursor: string | null = null;
}
