/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserFields } from '../entity/user';
import { assign } from '../../../support/mappers/assign';

/**
 * ユーザー（users）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserCondition {
  readonly id: number | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<UserFields> = {}) {
    assign(this, fields);
  }
}
