/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString } from '@cloop/shared';

/**
 * アイテムの着用の集計（着用履歴から数える）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearStatsVo {
  /**
   * コンストラクタです。
   *
   * @param itemId - アイテム ID
   * @param lastWornOn - 最終着用日（未着用は null）
   * @param wearCount - 着用回数
   */
  constructor(
    readonly itemId: number,
    /** 最終着用日（未着用は null）。 */
    readonly lastWornOn: DateString | null,
    readonly wearCount: number,
  ) {}

  /**
   * 未着用の集計を作ります。
   *
   * @param itemId - アイテム ID
   * @returns 未着用の集計
   */
  static none(itemId: number): WearStatsVo {
    return new WearStatsVo(itemId, null, 0);
  }
}
