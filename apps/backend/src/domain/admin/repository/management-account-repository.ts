/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountCondition } from '../condition/management-account-condition';
import type { ManagementAccount } from '../entity/management-account';

/**
 * 管理サイトのアカウント（management_accounts）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ManagementAccountRepository {
  /**
   * アカウントを 1 件取得します。
   *
   * @param condition - 検索条件
   * @returns アカウントのエンティティ。
   * 無ければ null
   */
  findById(condition: ManagementAccountCondition): Promise<ManagementAccount | null>;
  /**
   * アカウントを 1 件取得し、トランザクションの終わりまで行をロックします。
   *
   * @param condition - 検索条件
   * @returns アカウントのエンティティ。
   * 無ければ null
   */
  lockById(condition: ManagementAccountCondition): Promise<ManagementAccount | null>;
  /**
   * 条件に合うアカウントを、登録の新しい順に検索します（`limit`・`page` があれば、そのページだけ）。
   * `forUpdate` なら、条件に合う行とその範囲を、トランザクションの終わりまでロックします。
   *
   * @param condition - 検索条件
   * @returns アカウントのエンティティの一覧
   */
  findByCondition(condition: ManagementAccountCondition): Promise<ManagementAccount[]>;
  /**
   * 条件に合うアカウントの件数を返します（`limit`・`page` は使いません）。
   *
   * @param condition - 検索条件
   * @returns 件数
   */
  countByCondition(condition: ManagementAccountCondition): Promise<number>;
  /**
   * アカウントを登録します。
   *
   * @param account - 登録するアカウント
   * @returns ID の入ったアカウント
   * @throws AccountAlreadyExistsError 同じ Google の利用者 ID のアカウントがすでにあるとき
   */
  create(account: ManagementAccount): Promise<ManagementAccount>;
  /**
   * アカウントを更新します。
   *
   * @param account - 更新するアカウント
   */
  update(account: ManagementAccount): Promise<void>;
}
