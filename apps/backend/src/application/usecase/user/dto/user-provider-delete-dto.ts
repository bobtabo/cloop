import type { Provider } from '@cloop/shared';

/** 認証プロバイダーの解除の入力。 */
export class UserProviderDeleteDto {
  constructor(
    readonly userId: number,
    readonly provider: Provider,
  ) {}
}
