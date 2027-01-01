/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserOperationCondition } from '../condition/user-operation-condition';
import type { UserOperation } from '../entity/user-operation';

/**
 * 管理サイトからの利用者への操作の記録（user_operations）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface UserOperationRepository {
  /**
   * 条件に合う記録を、操作の新しい順に検索します（`limit`・`page` があれば、そのページだけ）。
   *
   * @param condition - 検索条件
   * @returns 記録のエンティティの一覧
   */
  findByCondition(condition: UserOperationCondition): Promise<UserOperation[]>;

  /**
   * 条件に合う記録の件数を返します（`limit`・`page` は使いません）。
   *
   * @param condition - 検索条件
   * @returns 件数
   */
  countByCondition(condition: UserOperationCondition): Promise<number>;

  /**
   * 記録を登録します。
   *
   * @param operation - 登録する記録
   * @returns ID の入った記録
   */
  create(operation: UserOperation): Promise<UserOperation>;
}
