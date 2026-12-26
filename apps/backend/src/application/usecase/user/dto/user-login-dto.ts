import type { SocialIdentity } from '../../../../domain/user/valueobject/social-identity';

/** ログインするユーザーの特定・登録の入力（検証したソーシャルログインの結果）。 */
export class UserLoginDto {
  constructor(readonly identity: SocialIdentity) {}
}
