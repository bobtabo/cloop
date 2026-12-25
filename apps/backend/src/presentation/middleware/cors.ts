import { cors } from 'hono/cors';
import { createMiddleware } from 'hono/factory';

import type { AppEnv } from '../http/env';

/**
 * クッキー（リフレッシュトークン）を送受信してよいパス（#28・#29）。
 * ログインはクッキーを受け取り、リフレッシュは送って受け取り、ログアウトは削除される（OpenAPI）。
 * Web アプリの API クライアント（@cloop/api の COOKIE_PATHS）と揃える。
 */
export const CREDENTIAL_PATHS: ReadonlySet<string> = new Set([
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/auth/logout',
]);

const ALLOW_HEADERS = ['Authorization', 'Content-Type', 'Idempotency-Key', 'X-Requested-With'];
const ALLOW_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const EXPOSE_HEADERS = ['X-Request-Id'];

/**
 * CORS（#29）。受け付けるオリジンは、その環境の Web アプリのオリジンだけにする（`*` は使わない）。
 * クッキーの送信（`Access-Control-Allow-Credentials: true`）は、クッキーを扱うログイン・リフレッシュ・ログアウトだけに許可する。
 * スマホアプリはブラウザーではないため、CORS の対象外。
 */
export const corsPolicy = (webOrigins: readonly string[]) => {
  const allowed = new Set(webOrigins);
  const origin = (requestOrigin: string) => (allowed.has(requestOrigin) ? requestOrigin : null);
  const common = { origin, allowHeaders: ALLOW_HEADERS, allowMethods: ALLOW_METHODS, exposeHeaders: EXPOSE_HEADERS };
  const withCredentials = cors({ ...common, credentials: true, maxAge: 600 });
  const withoutCredentials = cors({ ...common, credentials: false, maxAge: 600 });
  return createMiddleware<AppEnv>((c, next) =>
    (CREDENTIAL_PATHS.has(c.req.path) ? withCredentials : withoutCredentials)(c, next),
  );
};
