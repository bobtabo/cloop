/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { ManagementAccount } from '../entity/management-account';

/**
 * 管理サイトのログインの結果の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminLoginVo {
  /** ログインしたアカウント。 */
  readonly account!: ManagementAccount;
  /** 初回ログインで登録したか。 */
  readonly isNew!: boolean;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<AdminLoginVo, never>) {
    assign(this, fields);
  }
}
