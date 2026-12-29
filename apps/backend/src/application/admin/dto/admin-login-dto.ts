/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminIdentity } from '../../../domain/admin/valueobject/admin-authorization';

/**
 * 管理者のログインの入力（Google で確かめた結果）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminLoginDto {
  /**
   * コンストラクタです。
   *
   * @param identity - Google で確かめた管理者の情報
   */
  constructor(readonly identity: AdminIdentity) {}
}
