/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { Staff } from '../entity/staff';

/**
 * 管理サイトのログインの結果の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminLoginVo {
  /** ログインしたアカウント。 */
  readonly account!: Staff;
  /** 初回ログインで登録したか。 */
  readonly isNew!: boolean;
  /** 利用申請したか（初回ログイン・再申請の許可のあとのログイン、利用申請を通知する）。 */
  readonly applied!: boolean;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<AdminLoginVo, never>) {
    assign(this, fields);
  }
}
