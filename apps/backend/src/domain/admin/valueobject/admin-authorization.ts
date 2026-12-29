/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 管理サイトの Google のログインの認可の結果の値オブジェクトクラスです。
 * リクエストの本文から、`assign` で写します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminAuthorization {
  readonly code: string = '';
  readonly codeVerifier: string = '';
  readonly redirectUri: string = '';
  readonly nonce: string = '';
}
