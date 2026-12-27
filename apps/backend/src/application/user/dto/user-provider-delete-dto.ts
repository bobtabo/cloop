/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

/**
 * 認証プロバイダーの解除の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserProviderDeleteDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param provider - 解除するプロバイダー
   */
  constructor(
    readonly userId: number,
    readonly provider: Provider,
  ) {}
}
