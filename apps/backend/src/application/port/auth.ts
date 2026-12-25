import type { SocialAuthorization, SocialIdentity } from '../../domain/auth';

/**
 * ソーシャルログインの認証結果の検証（#25）。認可コードをトークンに交換し、ID トークン（またはプロフィール）を確かめる。
 * - 認可コード・PKCE の値・nonce の検証の失敗は BusinessRuleError（invalid_authorization）
 * - プロバイダーに接続できない・タイムアウトは ExternalServiceError
 * プロバイダーのトークンは検証に使った後に捨て、返さない（#28）。
 */
export interface SocialAuthVerifier {
  verify(authorization: SocialAuthorization): Promise<SocialIdentity>;
}

/**
 * 認可サーバー（#26）。JWT の発行と検証を依頼する。
 * - 無効・期限切れの JWT は UnauthenticatedError
 * - 接続できない・タイムアウト・5xx・設定の誤りは ExternalServiceError（検証を省いて処理を続けない）
 */
export interface AccessTokenIssuer {
  /** ユーザー ID を会員 ID として、JWT の発行を依頼する。 */
  issue(userId: number): Promise<string>;
}

export interface AccessTokenVerifier {
  /** expiresAt は JWT の有効期限（UNIX 時刻の秒）。 */
  verify(token: string): Promise<{ userId: number; expiresAt: number }>;
}

/** リフレッシュトークンの値の作成とハッシュ（#28）。DB にはハッシュだけを保存する。 */
export interface RefreshTokenGenerator {
  generate(): string;
  hash(token: string): string;
}
