/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Region } from '@cloop/shared';

/**
 * 天気予報の入力（リクエストから詰め替える、省略した項目は null）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WeatherForecastDetailDto {
  userId = 0;
  /** 活動地域（null は利用設定の活動地域）。 */
  region: Region | null = null;
  /** 日付（null は今日）。 */
  date: DateString | null = null;
}
