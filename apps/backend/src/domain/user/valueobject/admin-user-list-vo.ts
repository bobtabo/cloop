/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { AdminUserVo } from './admin-user-vo';

/** 利用状態ごとの件数（キーワードで絞ったうえでの件数）。 */
export type AdminUserCounts = {
  all: number;
  active: number;
  suspended: number;
};

/**
 * 管理サイトの利用者の一覧の 1 ページの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserListVo {
  readonly users!: readonly AdminUserVo[];
  readonly total!: number;
  readonly page!: number;
  readonly limit!: number;
  readonly counts!: AdminUserCounts;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<AdminUserListVo, never>) {
    assign(this, fields);
  }
}
