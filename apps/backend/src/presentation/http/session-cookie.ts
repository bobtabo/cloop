import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import { USER_SESSION_TTL_DAYS } from '../../domain/user/entity/user-session';
import type { AppEnv } from './env';

/** Web アプリのログイン状態のクッキー（JWT を入れる。JavaScript からは読めない）。 */
export const SESSION_COOKIE_NAME = 'cloop_session';

const cookieOptions = { path: '/api', httpOnly: true, secure: true, sameSite: 'Strict' } as const;

export function getSessionCookie(c: Context<AppEnv>): string | undefined {
  return getCookie(c, SESSION_COOKIE_NAME);
}

/** クッキーに JWT を入れる（有効期限は、ログイン状態の有効期限と同じ長さ）。 */
export function setSessionCookie(c: Context<AppEnv>, token: string): void {
  setCookie(c, SESSION_COOKIE_NAME, token, { ...cookieOptions, maxAge: USER_SESSION_TTL_DAYS * 24 * 60 * 60 });
}

export function clearSessionCookie(c: Context<AppEnv>): void {
  deleteCookie(c, SESSION_COOKIE_NAME, cookieOptions);
}
