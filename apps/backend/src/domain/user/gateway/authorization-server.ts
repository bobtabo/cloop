/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 認可サーバー（Gate）のインターフェースです。
 * ログインのときに、JWT の発行と検証を依頼します。
 * 接続できない・タイムアウト・5xx・設定の誤り・検証の失敗は ExternalServiceError（ログインを 503 にする）にします。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface AuthorizationServer {
  /**
   * ユーザー ID を会員 ID として、JWT の発行を依頼します。
   *
   * @param userId - ユーザー ID
   * @returns JWT
   * @throws ExternalServiceError 発行に失敗したとき
   */
  issue(userId: number): Promise<string>;
  /**
   * JWT を検証し、会員 ID（sub）を受け取ります。
   *
   * @param token - JWT
   * @returns 会員 ID
   * @throws ExternalServiceError 検証に失敗したとき
   */
  verify(token: string): Promise<{ memberId: string }>;
}
