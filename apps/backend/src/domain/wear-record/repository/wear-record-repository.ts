/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WearRecordCondition } from '../condition/wear-record-condition';
import type { WearRecord } from '../entity/wear-record';

/**
 * 着用履歴の Repository のインターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface WearRecordRepository {
  /**
   * 条件に合う着用履歴を、着用日の新しい順に取得します。
   *
   * @param condition - 検索条件
   * @returns 着用履歴の一覧
   */
  findByCondition(condition: WearRecordCondition): Promise<WearRecord[]>;
}
