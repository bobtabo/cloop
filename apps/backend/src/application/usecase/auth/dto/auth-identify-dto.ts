import type { SocialIdentity } from '../../../../domain/user/valueobject/social-identity';

/** ユーザーの特定・登録の入力（検証したソーシャルログインの結果）。 */
export class AuthIdentifyDto {
  constructor(readonly identity: SocialIdentity) {}
}
