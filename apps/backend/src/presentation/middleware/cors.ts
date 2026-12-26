import { cors } from 'hono/cors';

const ALLOW_HEADERS = ['Authorization', 'Content-Type', 'Idempotency-Key', 'X-Requested-With', 'X-User-Id'];
const ALLOW_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const EXPOSE_HEADERS = ['X-Request-Id'];

/**
 * CORS。受け付けるオリジンは、その環境の Web アプリのオリジンだけにする（`*` は使わない）。
 * Web アプリはログイン状態をクッキーで送るため、クッキーの送信（`Access-Control-Allow-Credentials: true`）を許可する
 * （CSRF の対策は認証のミドルウェアで行う）。スマホアプリはブラウザーではないため、CORS の対象外。
 */
export const corsPolicy = (webOrigins: readonly string[]) => {
  const allowed = new Set(webOrigins);
  return cors({
    origin: (requestOrigin: string) => (allowed.has(requestOrigin) ? requestOrigin : null),
    allowHeaders: ALLOW_HEADERS,
    allowMethods: ALLOW_METHODS,
    exposeHeaders: EXPOSE_HEADERS,
    credentials: true,
    maxAge: 600,
  });
};
