/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminAuthorization } from '../valueobject/admin-authorization';
import type { AdminIdentity } from '../valueobject/admin-identity';

/**
 * 管理サイトの Google のログインを確かめる Gateway インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface AdminAuthVerifier {
  /**
   * 認可コードを Google のトークンに交換し、ID トークンを確かめます。
   *
   * @param authorization - 認可の結果
   * @returns Google で確かめた管理者の情報
   * @throws BusinessRuleError 認可コード・PKCE・nonce・ID トークンの検証に失敗したとき（invalid_authorization）
   */
  verify(authorization: AdminAuthorization): Promise<AdminIdentity>;
}
