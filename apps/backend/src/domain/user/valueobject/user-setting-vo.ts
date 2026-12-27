/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';

/**
 * 利用設定の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserSettingVo {
  /**
   * コンストラクタです。
   *
   * @param region - 活動地域
   * @param temperatureTendency - 体感の傾向
   * @param lifestyle - ライフスタイル
   * @param version - バージョン（楽観排他ロック）
   */
  constructor(
    readonly region: Region | null,
    readonly temperatureTendency: TemperatureTendency,
    readonly lifestyle: Lifestyle | null,
    readonly version: number,
  ) {}
}
