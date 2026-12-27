/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

/**
 * 認証プロバイダーの連携の状態の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserProviderListDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param loginProvider - ログインに使った認証プロバイダー
   */
  constructor(
    readonly userId: number,
    /** いまのログイン状態のプロバイダー。 */
    readonly loginProvider: Provider,
  ) {}
}
