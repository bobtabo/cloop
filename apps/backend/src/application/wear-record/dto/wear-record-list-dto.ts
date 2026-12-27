/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Scene } from '@cloop/shared';

import type { WearRecordSortType } from '../../../domain/wear-record/valueobject/wear-record-cursor';

/** 1 ページの件数の既定値。 */
export const DEFAULT_WEAR_RECORD_LIMIT = 10;

/**
 * 着用履歴の一覧・検索の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordListDto {
  userId = 0;
  /** 着用日 From（含む）。 */
  wornOnFrom: DateString | null = null;
  /** 着用日 To（含む）。 */
  wornOnTo: DateString | null = null;
  /** 着用シーン（いずれか）。 */
  scenes: Scene[] = [];
  /** 着用したアイテム（いずれかを着用した履歴）。 */
  itemIds: number[] = [];
  /** 着用日の並び順の向き。 */
  sortType: WearRecordSortType = 'desc';
  /** 1 ページの件数。 */
  limit = DEFAULT_WEAR_RECORD_LIMIT;
  /** 前のページのカーソル。 */
  cursor: string | null = null;
}
