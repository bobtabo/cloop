/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

/**
 * プロバイダーの連携の状態（連携していない種類も含める）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ProviderLinkVo {
  /**
   * コンストラクタです。
   *
   * @param provider - 認証プロバイダー
   * @param linked - 連携しているか
   * @param isCurrent - ログイン中のプロバイダーか
   * @param linkedAt - 連携した日時（連携していなければ null）
   */
  constructor(
    readonly provider: Provider,
    readonly linked: boolean,
    /** ログイン中のプロバイダーなら true。 */
    readonly isCurrent: boolean,
    readonly linkedAt: Date | null,
  ) {}
}
