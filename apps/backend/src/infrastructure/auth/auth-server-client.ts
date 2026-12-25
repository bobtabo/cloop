import type { AccessTokenIssuer, AccessTokenVerifier } from '../../application/port/auth';
import type { Logger } from '../../application/port/logger';
import { ExternalServiceError, UnauthenticatedError } from '../../domain/error';
import type { ExternalFetch } from '../external/fetch';

/** 認可サーバーの設定（#26）。accessToken はクライアントのアクセストークン（秘密情報。バックエンドだけが持つ。#29）。 */
export type AuthServerOptions = {
  baseUrl: string;
  /** クライアント識別名（JWT の aud。検証 API のパス）。 */
  clientIdentifier: string;
  accessToken: string;
};

const SERVICE = 'auth_server';
/** 1 回の呼び出しのタイムアウト。同期の API（API Gateway の 29 秒）に、再試行を含めて収める。 */
const TIMEOUT_MS = 5_000;
/** 一時的な失敗の再試行の回数（どちらも GET で、繰り返しても結果は変わらない）。 */
const RETRIES = 1;

type IssueResponse = { token?: unknown };
type VerifyResponse = { member?: unknown; payload?: { exp?: unknown } };

/** 会員 ID（cloop のユーザー ID）を、ユーザー ID に戻す。 */
const toUserId = (member: unknown): number | null => {
  if (typeof member !== 'string' || !/^[1-9][0-9]*$/.test(member)) return null;
  const value = Number(member);
  return Number.isSafeInteger(value) ? value : null;
};

/**
 * 認可サーバーの JWT の発行・検証を依頼する（#26）。どちらも、クライアントのアクセストークンを Bearer で送る。
 * - 発行（GET /api/gate/issue?member=...）：会員 ID には cloop のユーザー ID を渡す（メールアドレスなどの個人情報は渡さない）
 * - 検証（GET /api/gate/client/{identifier}/verify?token=...）：会員 ID と有効期限を受け取る
 * - 接続できない・タイムアウト・5xx は ExternalServiceError（503）。アクセストークン・クライアント識別名の誤りも、利用者には 503 にしてログに error を出す
 */
export function createAuthServerClient(
  deps: { fetch: ExternalFetch; logger: Logger },
  options: AuthServerOptions,
): AccessTokenIssuer & AccessTokenVerifier {
  const base = options.baseUrl.replace(/\/+$/, '');
  const headers = { Authorization: `Bearer ${options.accessToken}`, Accept: 'application/json' };
  const call = (path: string, query: Record<string, string>) => {
    const url = new URL(`${base}${path}`);
    for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);
    return deps.fetch(url, { method: 'GET', headers }, { service: SERVICE, timeoutMs: TIMEOUT_MS, retries: RETRIES });
  };
  const misconfigured = (operation: string, status: number) => {
    deps.logger.error('auth_server_misconfigured', { operation, status });
    return new ExternalServiceError(SERVICE, { message: `${operation} responded ${status}` });
  };

  return {
    async issue(userId) {
      const response = await call('/api/gate/issue', { member: String(userId) });
      if (!response.ok) throw misconfigured('issue', response.status);
      const body = (await response.json().catch(() => null)) as IssueResponse | null;
      if (typeof body?.token !== 'string' || body.token === '') throw misconfigured('issue', response.status);
      return body.token;
    },

    async verify(token) {
      const response = await call(`/api/gate/client/${encodeURIComponent(options.clientIdentifier)}/verify`, {
        token,
      });
      // 署名・発行者・aud・有効期限の検証の失敗は 401、トークンの形の誤りは 400 が返る
      if (response.status === 401 || response.status === 400) throw new UnauthenticatedError('invalid_access_token');
      if (!response.ok) throw misconfigured('verify', response.status);
      const body = (await response.json().catch(() => null)) as VerifyResponse | null;
      const userId = toUserId(body?.member);
      const expiresAt = body?.payload?.exp;
      if (userId === null || typeof expiresAt !== 'number') throw new UnauthenticatedError('invalid_access_token');
      return { userId, expiresAt };
    },
  };
}
