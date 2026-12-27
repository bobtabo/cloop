/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WeatherCondition } from '@/features/history/types';

/** ホームに表示する今日の天気。 */
export type Weather = {
  area: string;
  highCelsius: number;
  lowCelsius: number;
  condition: WeatherCondition;
  /** 服装のアドバイス */
  advice: string;
};

/** 今日の時間帯ごとの天気（朝晩の冷え込みや雨具の判断に使う） */
export type HourlyForecast = {
  label: '朝' | '昼' | '夕方' | '夜';
  /** 時刻（時） */
  hour: number;
  celsius: number;
  condition: WeatherCondition;
  /** 降水確率（%） */
  precipitation: number;
};
