/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminCondition } from '../condition/admin-condition';
import type { Admin } from '../entity/admin';

/**
 * 管理者（admins）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface AdminRepository {
  /**
   * 管理者を 1 件取得します。
   *
   * @param condition - 検索条件
   * @returns 管理者のエンティティ。
   * 無ければ null
   */
  findById(condition: AdminCondition): Promise<Admin | null>;
  /**
   * 条件に合う管理者を、登録した順に検索します。
   *
   * @param condition - 検索条件
   * @returns 管理者のエンティティの一覧
   */
  findByCondition(condition: AdminCondition): Promise<Admin[]>;
  /**
   * 管理者を更新します。
   *
   * @param admin - 更新する管理者
   */
  update(admin: Admin): Promise<void>;
}
