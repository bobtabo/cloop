import type { Provider } from '@cloop/shared';

import type { SocialIdentity } from '../../../../domain/user/valueobject/social-identity';

/** 認証プロバイダーの追加の入力。 */
export class UserProviderAddDto {
  constructor(
    readonly userId: number,
    /** いまのログイン状態のプロバイダー。 */
    readonly loginProvider: Provider,
    /** 追加するプロバイダーで検証したソーシャルログインの結果。 */
    readonly identity: SocialIdentity,
  ) {}
}
