import type { SocialIdentity } from '../../../../domain/user/valueobject/social-identity';

/** 退会の入力。 */
export class AuthDeleteDto {
  constructor(
    readonly userId: number,
    /** 再認証で検証したソーシャルログインの結果。 */
    readonly identity: SocialIdentity,
    readonly requestId?: string,
  ) {}
}
