/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WearRecordDetailVo } from './wear-record-detail-vo';

/**
 * 着用履歴の一覧の 1 ページの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordListVo {
  /**
   * コンストラクタです。
   *
   * @param items - 着用履歴
   * @param nextCursor - 次のページのカーソル（次のページがなければ null）
   */
  constructor(
    readonly items: readonly WearRecordDetailVo[],
    readonly nextCursor: string | null,
  ) {}
}
