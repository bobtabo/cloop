/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context, MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';

import { ForbiddenError } from '../../errors/forbidden-error';
import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import type { AppEnv } from '../http/env';
import type { LoginSession } from '../http/login-session';
import type { LoginSessionStore } from '../http/login-session-store';
import { clearSessionCookie, getSessionCookie, hasSessionCookie, setSessionCookie } from '../http/session-cookie';
import { setUserId } from './request-context';

/**
 * 認証のミドルウェア。
 * ログイン状態を確かめ、ログイン中のユーザー ID を設定する（setUserId）。
 * 認証が要るルートは、これを付けてから requireUserId でユーザー ID を取る。
 */
export type Authenticator = MiddlewareHandler<AppEnv>;

/** スマホアプリが JWT と一緒に送るユーザー ID のヘッダー。 */
export const USER_ID_HEADER = 'X-User-Id';

/** 状態を変えないメソッド（CSRF の確認をしない）。 */
const SAFE_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * `Authorization: Bearer <JWT>` の JWT を取り出します。
 *
 * @param header - Authorization ヘッダー
 * @returns JWT。
 * 無い・形が違えば null
 */
export function bearerToken(header: string | undefined): string | null {
  const match = /^Bearer[ ]+([^\s]+)\s*$/i.exec(header ?? '');
  return match?.[1] ?? null;
}

/**
 * ユーザー ID（正の整数の文字列だけ）を読みます。
 *
 * @param value - ユーザー ID の文字列
 * @returns ユーザー ID。
 * 形が違えば null
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function parseUserId(value: string | undefined): number | null {
  if (value === undefined || !/^[1-9][0-9]{0,15}$/.test(value)) return null;
  const userId = Number(value);
  return Number.isSafeInteger(userId) ? userId : null;
}

/**
 * Web アプリのクッキーを使うリクエストの CSRF 対策をします。
 * 状態を変えるリクエストでは、独自のヘッダー（X-Requested-With、プリフライトのないリクエストを受け付けない）と、Web アプリのオリジンを確かめます。
 *
 * @param c - リクエストのコンテキスト
 * @param webOrigins - Web アプリのオリジン
 * @throws ForbiddenError 確かめに合格しないとき
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function assertWebRequest(c: Context<AppEnv>, webOrigins: ReadonlySet<string>): void {
  if (SAFE_METHODS.has(c.req.method)) return;
  if (!c.req.header('X-Requested-With')) throw new ForbiddenError('missing_x_requested_with');
  const origin = c.req.header('Origin');
  if (!origin || !webOrigins.has(origin)) throw new ForbiddenError('origin_not_allowed');
}

/**
 * リクエストのユーザー ID と JWT（スマホはヘッダー、Web はクッキー）を取り出します。
 *
 * @param c - リクエストのコンテキスト
 * @returns ユーザー ID・JWT・クッキーから取ったか
 * @throws UnauthenticatedError 無いとき
 */
function credentialsOf(c: Context<AppEnv>): { userId: number; token: string; cookie: boolean } {
  const bearer = bearerToken(c.req.header('Authorization'));
  if (bearer) {
    const userId = parseUserId(c.req.header(USER_ID_HEADER));
    if (userId === null) throw new UnauthenticatedError('missing_user_id');
    return { userId, token: bearer, cookie: false };
  }
  const cookie = getSessionCookie(c);
  if (cookie === null) throw new UnauthenticatedError('missing_access_token');
  const userId = parseUserId(cookie.userId);
  if (userId === null) throw new UnauthenticatedError('missing_user_id');
  return { userId, token: cookie.token, cookie: true };
}

/**
 * ログイン状態の認証のミドルウェアを作ります。
 * アプリは、ログインで受け取ったユーザー ID と JWT の組を送ります（スマホアプリは `Authorization: Bearer` と X-User-Id、Web アプリはクッキー）。
 * 組のログイン状態をキャッシュで確かめます（認可サーバーは呼ばず、JWT の中身も読みません）。
 * - 組が無い・ログイン状態が無い（ログアウト・退会・期限切れ）は 401 にします。
 *   キャッシュが使えなければ 503 にします
 * - Web アプリは、ログイン状態の保持期間を延ばしたら、クッキーの期限も延ばします
 *
 * @param deps - ログイン状態の置き場所・Web アプリのオリジン
 * @returns 認証のミドルウェア
 */
export function sessionAuthenticator(deps: {
  sessions: LoginSessionStore;
  webOrigins: readonly string[];
}): Authenticator {
  const webOrigins = new Set(deps.webOrigins);
  return createMiddleware<AppEnv>(async (c, next) => {
    let credentials;
    let found;
    try {
      credentials = credentialsOf(c);
      if (credentials.cookie) assertWebRequest(c, webOrigins);
      found = await deps.sessions.find(credentials.userId, credentials.token);
    } catch (error) {
      // 使えないクッキーは消す（ログイン画面に戻った後に、送り続けないため）
      if (error instanceof UnauthenticatedError && hasSessionCookie(c) && !bearerToken(c.req.header('Authorization'))) {
        clearSessionCookie(c);
      }
      throw error;
    }
    if (credentials.cookie && found.extended) setSessionCookie(c, found.session);
    c.set('loginSession', found.session);
    setUserId(c, found.session.userId);
    await next();
  });
}

/**
 * ログイン中のユーザー ID を返します。
 *
 * @param c - リクエストのコンテキスト
 * @returns ユーザー ID
 * @throws UnauthenticatedError 認証のミドルウェアを通っていないとき
 */
export function requireUserId(c: Context<AppEnv>): number {
  const userId = c.get('userId');
  if (userId === undefined) {
    throw new UnauthenticatedError('missing_user');
  }
  return userId;
}

/**
 * いまのログイン状態を返します。
 *
 * @param c - リクエストのコンテキスト
 * @returns ログイン状態
 * @throws UnauthenticatedError 認証のミドルウェアを通っていないとき
 */
export function requireLoginSession(c: Context<AppEnv>): LoginSession {
  const session = c.get('loginSession');
  if (session === undefined) {
    throw new UnauthenticatedError('missing_access_token');
  }
  return session;
}
