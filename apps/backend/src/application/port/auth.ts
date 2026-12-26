import type { SocialAuthorization } from '../../domain/user/valueobject/social-authorization';
import type { SocialIdentity } from '../../domain/user/valueobject/social-identity';

/**
 * ソーシャルログインの認証結果の検証。認可コードをトークンに交換し、ID トークン（またはプロフィール）を確かめる。
 * - 認可コード・PKCE の値・nonce の検証の失敗は BusinessRuleError（invalid_authorization）
 * - プロバイダーに接続できない・タイムアウトは ExternalServiceError
 * プロバイダーのトークンは検証に使った後に捨て、返さない。
 */
export interface SocialAuthVerifier {
  verify(authorization: SocialAuthorization): Promise<SocialIdentity>;
}

/**
 * 認可サーバー（Gate）。ログインのときに、JWT の発行と検証を依頼する。
 * 接続できない・タイムアウト・5xx・設定の誤り・検証の失敗は ExternalServiceError（ログインを 503 にする）。
 */
export interface AuthorizationServer {
  /** ユーザー ID を会員 ID として、JWT の発行を依頼する。 */
  issue(userId: number): Promise<string>;
  /** JWT を検証し、会員 ID（sub）を受け取る。 */
  verify(token: string): Promise<{ memberId: string }>;
}
