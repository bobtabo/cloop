import type { SocialIdentity } from '../../../../domain/user/valueobject/social-identity';

/** プロバイダーの追加の入力。 */
export class ProviderAddDto {
  constructor(
    readonly userId: number,
    readonly token: string,
    /** 追加するプロバイダーで検証したソーシャルログインの結果。 */
    readonly identity: SocialIdentity,
  ) {}
}
