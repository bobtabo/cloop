import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import type { AppEnv } from './env';
import type { LoginSession } from './login-session';
import { LOGIN_SESSION_TTL_SECONDS } from './login-session-store';

/** Web アプリのログイン状態のクッキー（JWT とユーザー ID。JavaScript からは読めない）。 */
export const SESSION_COOKIE_NAME = 'cloop_session';
export const USER_COOKIE_NAME = 'cloop_user';

const cookieOptions = { path: '/api', httpOnly: true, secure: true, sameSite: 'Strict' } as const;

/** クッキーのユーザー ID と JWT（どちらかが無ければ null。ユーザー ID の形は確かめない）。 */
export function getSessionCookie(c: Context<AppEnv>): { userId: string; token: string } | null {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  const userId = getCookie(c, USER_COOKIE_NAME);
  return token && userId ? { userId, token } : null;
}

/** クッキーにログイン状態を入れる（有効期限は、ログイン状態の保持期間と同じ長さ）。 */
export function setSessionCookie(c: Context<AppEnv>, session: LoginSession): void {
  const options = { ...cookieOptions, maxAge: LOGIN_SESSION_TTL_SECONDS };
  setCookie(c, SESSION_COOKIE_NAME, session.token, options);
  setCookie(c, USER_COOKIE_NAME, String(session.userId), options);
}

export function clearSessionCookie(c: Context<AppEnv>): void {
  deleteCookie(c, SESSION_COOKIE_NAME, cookieOptions);
  deleteCookie(c, USER_COOKIE_NAME, cookieOptions);
}

/** クッキーを送ってきたか（どちらか片方でも）。 */
export function hasSessionCookie(c: Context<AppEnv>): boolean {
  return getCookie(c, SESSION_COOKIE_NAME) !== undefined || getCookie(c, USER_COOKIE_NAME) !== undefined;
}
