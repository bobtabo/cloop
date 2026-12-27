/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Feeling, Region, Scene, WeatherCondition } from '@cloop/shared';

import type { WearRecordFields } from '../entity/wear-record';
import { assign } from '../../../support/mappers/assign';

/** 着用履歴の検索の条件（テーブルの列にない項目）。 */
export type WearRecordSearch = {
  /** 取得する件数の上限（着用日の新しい順）。null なら上限なし。 */
  limit: number | null;
};

/**
 * 着用履歴の検索の条件のクラスです。指定した項目（null 以外）すべてで絞り込み、着用日の新しい順に並べます。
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
  readonly limit: number | null = null;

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
