/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { WeatherCondition } from '@cloop/shared';

import type { WearRecord } from '../types';
import { DetailRow } from './DetailRow';

/**
 * 数値に単位を付けます（値がなければ「—」）。
 *
 * @param value - 数値
 * @param unit - 単位
 * @returns 表示する文字列
 */
const number = (value: number | null | undefined, unit: string) =>
  value === null || value === undefined ? '—' : `${value}${unit}`;

/**
 * 着用日の気象の行のコンポーネントです。
 * 気象を取得できなかったときは、その旨を 1 行で出します。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WeatherRows({ record }: { record: WearRecord }) {
  const weather = record.weather;
  if (!weather.observed_at) {
    return <DetailRow label="天気" value="気象情報を取得できませんでした" />;
  }
  return (
    <>
      <DetailRow
        label="天候"
        value={weather.weather_condition ? WeatherCondition.label(weather.weather_condition) : '—'}
      />
      <DetailRow
        label="最高／最低気温"
        value={`${number(weather.high_celsius, '℃')} / ${number(weather.low_celsius, '℃')}`}
      />
      <DetailRow label="降水量" value={number(weather.precipitation_mm, ' mm')} />
      <DetailRow label="湿度" value={number(weather.humidity_percent, '%')} />
      <DetailRow label="風速" value={number(weather.wind_speed_mps, ' m/s')} />
    </>
  );
}
