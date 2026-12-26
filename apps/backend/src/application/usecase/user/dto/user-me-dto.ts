import type { Provider } from '@cloop/shared';

/** ログイン中のユーザーの入力。 */
export class UserMeDto {
  constructor(
    readonly userId: number,
    /** いまのログイン状態のプロバイダー。 */
    readonly loginProvider: Provider,
  ) {}
}
