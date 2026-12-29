/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { AdminFields } from '../entity/admin';

/**
 * 管理者（admins）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminCondition {
  readonly id: number | null = null;
  readonly email: string | null = null;
  readonly name: string | null = null;
  readonly avatarUrl: string | null = null;
  readonly lastLoginAt: Date | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<AdminFields> = {}) {
    assign(this, fields);
  }
}
