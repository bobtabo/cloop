/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminIdentity } from '../../../domain/admin/valueobject/admin-identity';

/**
 * 管理サイトのログインの入力（Google で確かめた結果）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminLoginDto {
  /**
   * コンストラクタです。
   *
   * @param identity - Google で確かめたアカウントの情報
   * @param requestId - リクエスト ID（利用申請の通知のログに引き継ぐ）
   */
  constructor(
    readonly identity: AdminIdentity,
    readonly requestId?: string,
  ) {}
}
