/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

/**
 * ログイン状態（認証のミドルウェアが確かめて、リクエストに持たせる）のクラスです。
 *
 * ログインのときに認可サーバーが発行した JWT と、そのユーザー ID の組で 1 つです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class LoginSession {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param token - JWT
   * @param provider - ログインに使った認証プロバイダー
   */
  constructor(
    readonly userId: number,
    /** 認可サーバーが発行した JWT（中身は読まない）。 */
    readonly token: string,
    /** ログインに使ったプロバイダー（マイページの「ログイン中のプロバイダー」）。 */
    readonly provider: Provider,
  ) {}
}
