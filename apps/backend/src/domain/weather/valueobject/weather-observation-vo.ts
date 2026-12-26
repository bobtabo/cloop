import type { WeatherCondition } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** 着用日の気象（1 日分。取得できなかった項目は null）。着用履歴に保存する（#20・#35）。 */
export class WeatherObservationVo {
  readonly weatherCondition!: WeatherCondition | null;
  readonly highCelsius!: number | null;
  readonly lowCelsius!: number | null;
  readonly precipitationMm!: number | null;
  readonly humidityPercent!: number | null;
  readonly windSpeedMps!: number | null;
  /** 気象情報の取得日時。 */
  readonly observedAt!: Date;

  constructor(fields: Omit<WeatherObservationVo, never>) {
    assign(this, fields);
  }
}
