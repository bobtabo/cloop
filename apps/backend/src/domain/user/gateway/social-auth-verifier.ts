/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SocialAuthorization } from '../valueobject/social-authorization';
import type { SocialIdentity } from '../valueobject/social-identity';

/**
 * ソーシャルログインの認証結果を検証するインターフェースです。
 *
 * 認可コードをトークンに交換し、ID トークン（またはプロフィール）を確かめます。
 * プロバイダーのトークンは検証に使った後に捨て、返しません。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface SocialAuthVerifier {
  /**
   * ソーシャルログインの認証結果を検証し、本人の情報を返します。
   *
   * @param authorization - 認可コード・PKCE の値・nonce
   * @returns 本人の情報
   * @throws BusinessRuleError 認可コード・PKCE の値・nonce の検証に失敗したとき（invalid_authorization）
   * @throws ExternalServiceError プロバイダーに接続できない・タイムアウト
   */
  verify(authorization: SocialAuthorization): Promise<SocialIdentity>;
}
