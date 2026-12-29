/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';

import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import type { AdminSession } from '../http/admin-session';
import {
  clearAdminSessionCookie,
  getAdminSessionCookie,
  hasAdminSessionCookie,
  setAdminSessionCookie,
} from '../http/admin-session-cookie';
import type { AdminSessionStore } from '../http/admin-session-store';
import type { AppEnv } from '../http/env';
import { assertWebRequest, type Authenticator, parseUserId } from './authenticate';

/**
 * 管理者のログイン状態を確かめるミドルウェアを作ります。
 * 管理者のクッキーだけを受け付け、利用者のログイン状態では通しません。
 * 状態を変えるリクエストでは、CSRF 対策（`assertWebRequest`）も確かめます。
 *
 * @param deps - 管理者のログイン状態の置き場所・管理サイトのオリジン
 * @returns ミドルウェア
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function adminAuthenticator(deps: {
  sessions: AdminSessionStore;
  webOrigins: readonly string[];
}): Authenticator {
  const webOrigins = new Set(deps.webOrigins);
  return createMiddleware<AppEnv>(async (c, next) => {
    let found;
    try {
      const cookie = getAdminSessionCookie(c);
      if (cookie === null) throw new UnauthenticatedError('missing_admin_session');
      const adminId = parseUserId(cookie.adminId);
      if (adminId === null) throw new UnauthenticatedError('missing_admin_id');
      assertWebRequest(c, webOrigins);
      found = await deps.sessions.find(adminId, cookie.token);
    } catch (error) {
      // 使えないクッキーは消す（ログイン画面に戻った後に、送り続けないため）
      if (error instanceof UnauthenticatedError && hasAdminSessionCookie(c)) clearAdminSessionCookie(c);
      throw error;
    }
    if (found.extended) setAdminSessionCookie(c, found.session);
    c.set('adminSession', found.session);
    await next();
  });
}

/**
 * ログイン中の管理者のログイン状態を返します。
 *
 * @param c - リクエストのコンテキスト
 * @returns 管理者のログイン状態
 * @throws UnauthenticatedError `adminAuthenticator` を通っていないとき
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function requireAdminSession(c: Context<AppEnv>): AdminSession {
  const session = c.get('adminSession');
  if (session === undefined) throw new UnauthenticatedError('missing_admin_session');
  return session;
}
