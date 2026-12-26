import type { Context, MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';

import { AuthAuthenticate } from '../../application/usecase/auth/auth-authenticate';
import { AuthService, type AuthServiceDeps } from '../../application/usecase/auth/auth-service';
import { AuthAuthenticateDto } from '../../application/usecase/auth/dto/auth-authenticate-dto';
import { ForbiddenError, UnauthenticatedError } from '../../domain/error';
import type { AppEnv } from '../http/env';
import { clearSessionCookie, getSessionCookie, setSessionCookie } from '../http/session-cookie';
import { setUserId } from './request-context';

/**
 * 認証のミドルウェア。ログイン状態を確かめ、ログイン中のユーザー ID を設定する（setUserId）。
 * 認証が要るルートは、これを付けてから requireUserId でユーザー ID を取る。
 */
export type Authenticator = MiddlewareHandler<AppEnv>;

/** 状態を変えないメソッド（CSRF の確認をしない）。 */
const SAFE_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS']);

/** `Authorization: Bearer <JWT>` の JWT（無い・形が違えば null）。 */
export function bearerToken(header: string | undefined): string | null {
  const match = /^Bearer[ ]+([^\s]+)\s*$/i.exec(header ?? '');
  return match?.[1] ?? null;
}

/**
 * Web アプリのクッキーを使うリクエストの CSRF 対策。状態を変えるリクエストでは、
 * 独自のヘッダー（X-Requested-With。プリフライトのないリクエストを受け付けない）と、Web アプリのオリジンを確かめる。
 */
function assertWebRequest(c: Context<AppEnv>, webOrigins: ReadonlySet<string>): void {
  if (SAFE_METHODS.has(c.req.method)) return;
  if (!c.req.header('X-Requested-With')) throw new ForbiddenError('missing_x_requested_with');
  const origin = c.req.header('Origin');
  if (!origin || !webOrigins.has(origin)) throw new ForbiddenError('origin_not_allowed');
}

/**
 * ログイン状態の認証。スマホアプリは `Authorization: Bearer` で、Web アプリはクッキーで JWT を送る。
 * JWT のログイン状態を DB で確かめる（認可サーバーは呼ばない）。
 * - JWT が無い・ログイン状態が無い（ログアウト・退会）・期限切れは 401
 * - Web アプリは、ログイン状態の有効期限を延ばしたら、クッキーの期限も延ばす
 */
export function sessionAuthenticator(
  deps: Omit<AuthServiceDeps, 'logger'> & { webOrigins: readonly string[] },
): Authenticator {
  const webOrigins = new Set(deps.webOrigins);
  return createMiddleware<AppEnv>(async (c, next) => {
    const bearer = bearerToken(c.req.header('Authorization'));
    const cookie = bearer ? undefined : getSessionCookie(c);
    const token = bearer ?? cookie;
    if (!token) throw new UnauthenticatedError('missing_access_token');
    if (cookie) assertWebRequest(c, webOrigins);

    const service = new AuthService({ ...deps, logger: c.get('logger') });
    let session;
    try {
      session = await new AuthAuthenticate(service).execute(new AuthAuthenticateDto(token));
    } catch (error) {
      // 使えないクッキーは消す（ログイン画面に戻った後に、送り続けないため）
      if (cookie && error instanceof UnauthenticatedError) clearSessionCookie(c);
      throw error;
    }
    if (cookie && session.extended) setSessionCookie(c, cookie);
    c.set('sessionToken', token);
    setUserId(c, session.userId);
    await next();
  });
}

/** ログイン中のユーザー ID。認証のミドルウェアを通っていなければ 401。 */
export function requireUserId(c: Context<AppEnv>): number {
  const userId = c.get('userId');
  if (userId === undefined) {
    throw new UnauthenticatedError('missing_user');
  }
  return userId;
}

/** いまのログイン状態の JWT。認証のミドルウェアを通っていなければ 401。 */
export function requireSessionToken(c: Context<AppEnv>): string {
  const token = c.get('sessionToken');
  if (token === undefined) {
    throw new UnauthenticatedError('missing_access_token');
  }
  return token;
}
