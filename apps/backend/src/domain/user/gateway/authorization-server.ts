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
