/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

/**
 * ログイン中のユーザー（マイページ上部）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserMeVo {
  /**
   * コンストラクタです。
   *
   * @param loginProvider - ログインに使った認証プロバイダー
   * @param avatarUrl - アバター画像の URL
   */
  constructor(
    readonly loginProvider: Provider,
    /** ログイン中のプロバイダーの連携のアバター（解除済み・未設定・Amazon は null）。 */
    readonly avatarUrl: string | null,
  ) {}
}
