/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Feeling, Region, Scene, WeatherCondition } from '@cloop/shared';

import type { WearRecordFields } from '../entity/wear-record';
import type { WearRecordCursor, WearRecordSortType } from '../valueobject/wear-record-cursor';
import { assign } from '../../../support/mappers/assign';

/** 着用履歴の検索の条件（テーブルの列にない項目）。 */
export type WearRecordSearch = {
  /** 着用日の範囲（両端を含む）。 */
  wornOnFrom: DateString | null;
  wornOnTo: DateString | null;
  /** 着用シーン（いずれか）。 */
  scenes: readonly Scene[] | null;
  /** 着用したアイテム（いずれかを着用した履歴）。 */
  itemIds: readonly number[] | null;
  /** 着用日の並び順の向き（同じ日は ID の同じ向き）。 */
  sortType: WearRecordSortType;
  /**
   * 取得する件数の上限。
   * null なら上限なし。
   */
  limit: number | null;
  /** 前のページの最後の行（この行より後ろだけを読む）。 */
  after: WearRecordCursor | null;
};

/**
 * 着用履歴の検索の条件のクラスです。
 * 指定した項目（null 以外）すべてで絞り込み、着用日の順（既定は新しい順）に並べます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordCondition {
  readonly id: number | null = null;
  readonly userId: number | null = null;
  readonly wornOn: DateString | null = null;
  readonly region: Region | null = null;
  readonly scene: Scene | null = null;
  readonly weatherCondition: WeatherCondition | null = null;
  readonly feeling: Feeling | null = null;
  readonly satisfaction: number | null = null;
  readonly wornOnFrom: DateString | null = null;
  readonly wornOnTo: DateString | null = null;
  readonly scenes: readonly Scene[] | null = null;
  readonly itemIds: readonly number[] | null = null;
  readonly sortType: WearRecordSortType = 'desc';
  readonly limit: number | null = null;
  readonly after: WearRecordCursor | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 絞り込む項目
   */
  constructor(
    fields: Partial<
      Pick<
        WearRecordFields,
        'id' | 'userId' | 'wornOn' | 'region' | 'scene' | 'weatherCondition' | 'feeling' | 'satisfaction'
      > &
        WearRecordSearch
    > = {},
  ) {
    assign(this, fields);
  }
}
