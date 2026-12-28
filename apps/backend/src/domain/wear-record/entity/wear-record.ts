/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Feeling, Region, Scene, WeatherCondition } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { WeatherObservationVo } from '../../weather/valueobject/weather-observation-vo';

/** 着用情報（登録・編集で受け取る項目）。 */
export type WearRecordInput = {
  wornOn: DateString;
  region: Region;
  scene: Scene | null;
};

/** 着用時の評価（体感・満足度・メモ）。 */
export type WearEvaluation = {
  feeling: Feeling | null;
  satisfaction: number | null;
  memo: string | null;
};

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

  /**
   * 新しい着用履歴を作ります（気象は observe で入れます）。
   *
   * @param userId - ユーザー ID
   * @param input - 着用情報
   * @param evaluation - 着用時の評価
   * @param now - 現在日時
   * @returns 未登録の着用履歴
   */
  static create(userId: number, input: WearRecordInput, evaluation: WearEvaluation, now: Date): WearRecord {
    return new WearRecord({
      ...input,
      ...evaluation,
      id: null,
      userId,
      weatherCondition: null,
      highCelsius: null,
      lowCelsius: null,
      precipitationMm: null,
      humidityPercent: null,
      windSpeedMps: null,
      weatherObservedAt: null,
      version: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  /**
   * 登録済みの着用履歴の ID を返します。
   *
   * @returns 着用履歴 ID
   * @throws Error 未登録のとき
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録の着用履歴です');
    return this.id;
  }

  /**
   * 着用日・活動地域が、渡した着用情報と違うか（違えば気象を取り直す）を判定します。
   *
   * @param input - 着用情報
   * @returns 着用日・活動地域のどちらかが違えば true
   */
  isWeatherChangedBy(input: WearRecordInput): boolean {
    return this.wornOn !== input.wornOn || this.region !== input.region;
  }

  /**
   * 着用情報を訂正します。
   *
   * @param input - 着用情報
   * @param now - 現在日時
   */
  changeRecord(input: WearRecordInput, now: Date): void {
    assign(this, input);
    this.updatedAt = now;
  }

  /**
   * 気象の観測値を入れます（取得できなかったときは、すべて null にします）。
   *
   * @param observation - 気象の観測値
   */
  observe(observation: WeatherObservationVo | null): void {
    this.weatherCondition = observation?.weatherCondition ?? null;
    this.highCelsius = observation?.highCelsius ?? null;
    this.lowCelsius = observation?.lowCelsius ?? null;
    this.precipitationMm = observation?.precipitationMm ?? null;
    this.humidityPercent = observation?.humidityPercent ?? null;
    this.windSpeedMps = observation?.windSpeedMps ?? null;
    this.weatherObservedAt = observation?.observedAt ?? null;
  }

  /**
   * 着用時の評価を入れます。
   *
   * @param evaluation - 着用時の評価
   * @param now - 現在日時
   */
  evaluate(evaluation: WearEvaluation, now: Date): void {
    assign(this, evaluation);
    this.updatedAt = now;
  }
}
