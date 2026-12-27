/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Feeling, Region, Scene, WeatherCondition } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

export type WearRecordFields = {
  id: number | null;
  userId: number;
  wornOn: DateString;
  region: Region;
  scene: Scene | null;
  weatherCondition: WeatherCondition | null;
  highCelsius: number | null;
  lowCelsius: number | null;
  precipitationMm: number | null;
  humidityPercent: number | null;
  windSpeedMps: number | null;
  weatherObservedAt: Date | null;
  feeling: Feeling | null;
  satisfaction: number | null;
  memo: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * 着用履歴（wear_records の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecord {
  id!: number | null;
  userId!: number;
  wornOn!: DateString;
  region!: Region;
  scene!: Scene | null;
  weatherCondition!: WeatherCondition | null;
  highCelsius!: number | null;
  lowCelsius!: number | null;
  precipitationMm!: number | null;
  humidityPercent!: number | null;
  windSpeedMps!: number | null;
  weatherObservedAt!: Date | null;
  feeling!: Feeling | null;
  satisfaction!: number | null;
  memo!: string | null;
  version!: number;
  createdAt!: Date;
  updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 着用履歴の項目
   */
  constructor(fields: WearRecordFields) {
    assign(this, fields);
  }
}
