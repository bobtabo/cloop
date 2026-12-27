/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Region, WeatherCondition } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/**
 * 天気予報（活動地域・日付の 1 日分。取得できなかった項目は null）の値オブジェクトクラスです。
 *
 * 天気予報はテーブルにせず、外部 API から取得します（#20・#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WeatherForecastVo {
  readonly region!: Region;
  readonly date!: DateString;
  readonly weatherCondition!: WeatherCondition | null;
  readonly highCelsius!: number | null;
  readonly lowCelsius!: number | null;
  /** 降水確率（%）。 */
  readonly precipitationProbability!: number | null;
  readonly humidityPercent!: number | null;
  readonly windSpeedMps!: number | null;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<WeatherForecastVo, never>) {
    assign(this, fields);
  }
}
