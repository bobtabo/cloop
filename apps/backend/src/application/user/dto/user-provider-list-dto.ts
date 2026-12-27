import type { Provider } from '@cloop/shared';

/** 認証プロバイダーの連携の状態の入力。 */
export class UserProviderListDto {
  constructor(
    readonly userId: number,
    /** いまのログイン状態のプロバイダー。 */
    readonly loginProvider: Provider,
  ) {}
}
