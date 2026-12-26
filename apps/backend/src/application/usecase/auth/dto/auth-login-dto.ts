import type { Provider } from '@cloop/shared';

/** ログイン状態の保存の入力。 */
export class AuthLoginDto {
  constructor(
    readonly userId: number,
    /** 認可サーバーが発行した JWT。 */
    readonly token: string,
    readonly provider: Provider,
    readonly isNewUser: boolean,
  ) {}
}
