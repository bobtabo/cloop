import type { Context } from 'hono';
import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import type { AccountCleanupQueue } from '../../application/port/account-cleanup';
import type { SocialAuthVerifier } from '../../application/port/auth';
import { deleteAccount } from '../../application/usecase/account/accounts';
import { getMe, login, logout, refreshSession, type SessionDeps } from '../../application/usecase/auth/sessions';
import type { SettingsRepository } from '../../domain/account';
import { REFRESH_TOKEN_TTL_DAYS, type SocialAuthorization } from '../../domain/auth';
import { ForbiddenError, UnauthenticatedError } from '../../domain/error';
import type { AppEnv, BodyOf } from '../http/env';
import { type Authenticator, requireUserId } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/** リフレッシュトークンのクッキー（Web アプリだけ。#28・#29）。 */
export const REFRESH_COOKIE_NAME = 'cloop_refresh_token';
/** クッキーの送り先。リフレッシュ・ログアウト（と退会）の API に限る。 */
const REFRESH_COOKIE_PATH = '/api/auth';

const cookieOptions = {
  path: REFRESH_COOKIE_PATH,
  httpOnly: true,
  secure: true,
  sameSite: 'Strict',
} as const;

const setRefreshCookie = (c: Context<AppEnv>, token: string) =>
  setCookie(c, REFRESH_COOKIE_NAME, token, { ...cookieOptions, maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 });

const clearRefreshCookie = (c: Context<AppEnv>) => deleteCookie(c, REFRESH_COOKIE_NAME, cookieOptions);

/**
 * Web アプリのクッキーを使うリクエストの CSRF 対策（#29）。
 * 独自のヘッダー（X-Requested-With。プリフライトのないリクエストを受け付けない）と、Web アプリのオリジンを確かめる。
 */
const assertWebRequest = (c: Context<AppEnv>, webOrigins: ReadonlySet<string>) => {
  if (!c.req.header('X-Requested-With')) throw new ForbiddenError('missing_x_requested_with');
  const origin = c.req.header('Origin');
  if (!origin || !webOrigins.has(origin)) throw new ForbiddenError('origin_not_allowed');
};

/** ソーシャルログインの認証結果（ログイン・プロバイダーの追加・退会の再認証で同じ形）。 */
export const toSocialAuthorization = (body: BodyOf<'login'>): SocialAuthorization => ({
  provider: body.provider,
  platform: body.platform,
  code: body.code,
  codeVerifier: body.code_verifier,
  redirectUri: body.redirect_uri,
  nonce: body.nonce ?? null,
});

/** 本文のリフレッシュトークン（スマホアプリ）。無ければ null。 */
const bodyRefreshToken = (body: { refresh_token?: string } | undefined): string | null =>
  body?.refresh_token ? body.refresh_token : null;

/**
 * 認証の API（#25〜#28・#32）。
 * - Web アプリにはリフレッシュトークンを HttpOnly のクッキーで返し、本文には含めない
 * - スマホアプリには本文で返し、本文で受け取る
 */
export function authRoute(
  deps: Omit<SessionDeps, 'logger'> & {
    authenticate: Authenticator;
    verifier: SocialAuthVerifier;
    settings: SettingsRepository;
    cleanupQueue: AccountCleanupQueue;
    webOrigins: readonly string[];
  },
) {
  const webOrigins = new Set(deps.webOrigins);
  const sessionDeps = (c: Context<AppEnv>) => ({ ...deps, logger: c.get('logger') });

  return new Hono<AppEnv>()
    .post('/auth/login', validate('login'), async (c) => {
      const body = c.get('input').body as BodyOf<'login'>;
      const result = await login(sessionDeps(c), toSocialAuthorization(body));
      if (body.platform === 'web') {
        setRefreshCookie(c, result.refreshToken);
        return c.json({ access_token: result.accessToken, is_new_user: result.isNewUser });
      }
      return c.json({
        access_token: result.accessToken,
        refresh_token: result.refreshToken,
        is_new_user: result.isNewUser,
      });
    })
    .post('/auth/refresh', validate('refreshToken'), async (c) => {
      const native = bodyRefreshToken(c.get('input').body as BodyOf<'refreshToken'> | undefined);
      if (native) {
        const tokens = await refreshSession(sessionDeps(c), native);
        return c.json({ access_token: tokens.accessToken, refresh_token: tokens.refreshToken });
      }
      const cookie = getCookie(c, REFRESH_COOKIE_NAME);
      if (!cookie) throw new UnauthenticatedError('missing_refresh_token');
      assertWebRequest(c, webOrigins);
      try {
        const tokens = await refreshSession(sessionDeps(c), cookie);
        setRefreshCookie(c, tokens.refreshToken);
        return c.json({ access_token: tokens.accessToken });
      } catch (error) {
        // 使えないトークンのクッキーは消す（ログイン画面に戻った後に、送り続けないため）
        if (error instanceof UnauthenticatedError) clearRefreshCookie(c);
        throw error;
      }
    })
    .post('/auth/logout', deps.authenticate, validate('logout'), async (c) => {
      const native = bodyRefreshToken(c.get('input').body as BodyOf<'logout'> | undefined);
      const cookie = getCookie(c, REFRESH_COOKIE_NAME) ?? null;
      await logout(sessionDeps(c), requireUserId(c), native ?? cookie);
      if (cookie) clearRefreshCookie(c);
      return c.json({ message: 'SUCCESS' });
    })
    .get('/auth/me', deps.authenticate, async (c) => {
      const me = await getMe(sessionDeps(c), requireUserId(c));
      return c.json({ login_provider: me.loginProvider, avatar_url: me.avatarUrl });
    })
    .delete('/auth/me/delete', deps.authenticate, validate('deleteMe'), async (c) => {
      const body = c.get('input').body as BodyOf<'deleteMe'>;
      await deleteAccount(sessionDeps(c), requireUserId(c), toSocialAuthorization(body), c.get('requestId'));
      // Web アプリは、リフレッシュトークンのクッキーを消す（トークンは DB の削除で使えなくなっている）
      if (body.platform === 'web') clearRefreshCookie(c);
      return c.json({ message: 'SUCCESS' });
    });
}
