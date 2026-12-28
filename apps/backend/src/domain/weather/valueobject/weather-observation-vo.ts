/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WeatherCondition } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/**
 * 着用日の気象（1 日分、取得できなかった項目は null）の値オブジェクトクラスです。
 * 着用履歴に保存します（#20・#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WeatherObservationVo {
  readonly weatherCondition!: WeatherCondition | null;
  readonly highCelsius!: number | null;
  readonly lowCelsius!: number | null;
  readonly precipitationMm!: number | null;
  readonly humidityPercent!: number | null;
  readonly windSpeedMps!: number | null;
  /** 気象情報の取得日時。 */
  readonly observedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<WeatherObservationVo, never>) {
    assign(this, fields);
  }
}
