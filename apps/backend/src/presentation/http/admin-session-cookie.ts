/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import type { AdminSession } from './admin-session';
import { ADMIN_SESSION_TTL_SECONDS } from './admin-session-store';
import type { AppEnv } from './env';

/** 管理者のセッションのトークンのクッキー。 */
export const ADMIN_SESSION_COOKIE_NAME = 'cloop_admin_session';
/** 管理者 ID のクッキー。 */
export const ADMIN_ID_COOKIE_NAME = 'cloop_admin';

/** 管理サイトの API にだけ送る（利用者の API には送らない）。 */
const cookieOptions = { path: '/api/admin', httpOnly: true, secure: true, sameSite: 'Strict' } as const;

/**
 * 管理者のクッキーを読みます。
 *
 * @param c - リクエストのコンテキスト
 * @returns 管理者 ID とトークン。
 * どちらかが無ければ null
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function getAdminSessionCookie(c: Context<AppEnv>): { adminId: string; token: string } | null {
  const token = getCookie(c, ADMIN_SESSION_COOKIE_NAME);
  const adminId = getCookie(c, ADMIN_ID_COOKIE_NAME);
  return token && adminId ? { adminId, token } : null;
}

/**
 * 管理者のクッキーを設定します。
 *
 * @param c - リクエストのコンテキスト
 * @param session - 管理者のログイン状態
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function setAdminSessionCookie(c: Context<AppEnv>, session: AdminSession): void {
  const options = { ...cookieOptions, maxAge: ADMIN_SESSION_TTL_SECONDS };
  setCookie(c, ADMIN_SESSION_COOKIE_NAME, session.token, options);
  setCookie(c, ADMIN_ID_COOKIE_NAME, String(session.adminId), options);
}

/**
 * 管理者のクッキーを削除します。
 *
 * @param c - リクエストのコンテキスト
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function clearAdminSessionCookie(c: Context<AppEnv>): void {
  deleteCookie(c, ADMIN_SESSION_COOKIE_NAME, cookieOptions);
  deleteCookie(c, ADMIN_ID_COOKIE_NAME, cookieOptions);
}

/**
 * 管理者のクッキーを、どちらか 1 つでも送ってきたかを返します。
 *
 * @param c - リクエストのコンテキスト
 * @returns 送ってきたら true
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function hasAdminSessionCookie(c: Context<AppEnv>): boolean {
  return getCookie(c, ADMIN_SESSION_COOKIE_NAME) !== undefined || getCookie(c, ADMIN_ID_COOKIE_NAME) !== undefined;
}
