import type { Provider } from '@cloop/shared';

/**
 * ログイン状態（認証のミドルウェアが確かめて、リクエストに持たせる）。
 * ログインのときに認可サーバーが発行した JWT と、そのユーザー ID の組で 1 つ。
 */
export class LoginSession {
  constructor(
    readonly userId: number,
    /** 認可サーバーが発行した JWT（中身は読まない）。 */
    readonly token: string,
    /** ログインに使ったプロバイダー（マイページの「ログイン中のプロバイダー」）。 */
    readonly provider: Provider,
  ) {}
}
