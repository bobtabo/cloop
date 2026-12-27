/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemSummaryVo } from './item-summary-vo';

/**
 * アイテムの一覧の 1 ページの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemListVo {
  /**
   * コンストラクタです。
   *
   * @param items - ページのアイテム
   * @param nextCursor - 次のページのカーソル（次のページが無ければ null）
   */
  constructor(
    readonly items: readonly ItemSummaryVo[],
    /** 次のページのカーソル（最後のページは null）。 */
    readonly nextCursor: string | null,
  ) {}
}
