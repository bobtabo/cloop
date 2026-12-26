import type { SocialAuthorization } from '../valueobject/social-authorization';
import type { SocialIdentity } from '../valueobject/social-identity';

/**
 * ソーシャルログインの認証結果の検証。認可コードをトークンに交換し、ID トークン（またはプロフィール）を確かめる。
 * - 認可コード・PKCE の値・nonce の検証の失敗は BusinessRuleError（invalid_authorization）
 * - プロバイダーに接続できない・タイムアウトは ExternalServiceError
 * プロバイダーのトークンは検証に使った後に捨て、返さない。
 */
export interface SocialAuthVerifier {
  verify(authorization: SocialAuthorization): Promise<SocialIdentity>;
}
