/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffOperationCondition } from '../condition/staff-operation-condition';
import type { StaffOperation } from '../entity/staff-operation';

/**
 * アカウントへの操作の記録（staff_operations）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface StaffOperationRepository {
  /**
   * 条件に合う記録を、操作の新しい順に検索します（`limit`・`page` があれば、そのページだけ）。
   *
   * @param condition - 検索条件
   * @returns 記録のエンティティの一覧
   */
  findByCondition(condition: StaffOperationCondition): Promise<StaffOperation[]>;

  /**
   * 条件に合う記録の件数を返します（`limit`・`page` は使いません）。
   *
   * @param condition - 検索条件
   * @returns 件数
   */
  countByCondition(condition: StaffOperationCondition): Promise<number>;

  /**
   * 記録を登録します。
   *
   * @param operation - 登録する記録
   * @returns ID の入った記録
   */
  create(operation: StaffOperation): Promise<StaffOperation>;
}
