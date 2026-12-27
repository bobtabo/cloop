/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Feeling, Region, Scene, WeatherCondition } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { WornItemVo } from './worn-item-vo';

/** 着用日の気象の観測値（取得できなかった項目は null）。 */
export type WearWeather = {
  weatherCondition: WeatherCondition | null;
  highCelsius: number | null;
  lowCelsius: number | null;
  precipitationMm: number | null;
  humidityPercent: number | null;
  windSpeedMps: number | null;
  observedAt: Date | null;
};

/**
 * 着用履歴（着用情報・着用したアイテム・気象・評価）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordDetailVo {
  readonly id!: number;
  readonly wornOn!: DateString;
  readonly region!: Region;
  readonly scene!: Scene | null;
  readonly items!: readonly WornItemVo[];
  readonly weather!: WearWeather;
  readonly feeling!: Feeling | null;
  readonly satisfaction!: number | null;
  readonly memo!: string | null;
  readonly version!: number;
  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<WearRecordDetailVo, never>) {
    assign(this, fields);
  }
}
