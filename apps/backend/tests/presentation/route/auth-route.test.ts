/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { ExternalServiceError } from '../../../src/errors/external-service-error';
import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { testApp } from '../../helpers/test-helpers';
import { LOGIN_SESSION_TTL_SECONDS } from '../../../src/presentation/http/login-session-store';
import { SESSION_COOKIE_NAME, USER_COOKIE_NAME } from '../../../src/presentation/http/session-cookie';

const WEB_ORIGIN = 'https://web.example.test';
const DAY_MS = 24 * 60 * 60 * 1000;
const TTL_MS = LOGIN_SESSION_TTL_SECONDS * 1000;

/** スマホアプリが送る、ユーザー ID と JWT の組。 */
const BEARER = { Authorization: 'Bearer jwt-1', 'X-User-Id': '1' };
/** Web アプリが送るクッキー。 */
const WEB_COOKIE = { Cookie: `${SESSION_COOKIE_NAME}=jwt-1; ${USER_COOKIE_NAME}=1` };

const loginBody = (platform: 'web' | 'ios', code = 'code-g1') => ({
  provider: 'google',
  platform,
  code,
  code_verifier: 'verifier',
  redirect_uri: 'http://localhost:3001/auth/callback/google',
  nonce: 'nonce',
});

const json = (body: unknown, headers: Record<string, string> = {}, method = 'POST') => ({
  method,
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

/** ログイン状態の認証で組んだアプリ（時刻は動かせる）。 */
function setup() {
  const clock = { now: new Date('2026-12-26T10:00:00+09:00') };
  const auth = fakeAuthDeps(() => clock.now);
  const { app, lines } = testApp({ auth, authenticate: undefined, now: () => clock.now });
  return { app, auth, lines, clock };
}

/** Set-Cookie のクッキーの値と属性。 */
function setCookie(response: Response, name: string) {
  const header = response.headers.getSetCookie().find((c) => c.startsWith(`${name}=`));
  if (!header) return null;
  const [pair, ...attributes] = header.split(';').map((part) => part.trim());
  return { value: decodeURIComponent(pair!.slice(name.length + 1)), attributes };
}

describe('POST /api/auth/login', () => {
  it('スマホは本文で JWT とユーザー ID を返し、ログイン状態をキャッシュに保存する（クッキーは使わない）', async () => {
    const { app, auth, lines } = setup();
    const response = await app.request('/api/auth/login', json(loginBody('ios')));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ access_token: 'jwt-1', user_id: 1, is_new_user: true, status: 'active' });
    expect(setCookie(response, SESSION_COOKIE_NAME)).toBeNull();
    // キーは「session:ユーザー ID:JWT のハッシュ」、JWT そのものは保存しない
    const keys = auth.sessionCache.liveKeys();
    expect(keys).toEqual([expect.stringMatching(/^session:1:[0-9a-f]{64}$/)]);
    expect(JSON.stringify([...auth.sessionCache.entries])).not.toContain('jwt-1');
    expect(lines.find((line) => line.message === 'login')).toMatchObject({
      user_id: 1,
      is_new_user: true,
      status: 'active',
    });

    const again = await app.request('/api/auth/login', json(loginBody('ios')));
    expect(await again.json()).toEqual({ access_token: 'jwt-1', user_id: 1, is_new_user: false, status: 'active' });
    // 認可サーバーが同じ JWT を返したら、ログイン状態は 1 つにまとめる
    expect(auth.sessionCache.liveKeys()).toEqual(keys);
  });

  it('Web は JWT とユーザー ID を HttpOnly のクッキーで返し、本文には含めない', async () => {
    const { app } = setup();
    const response = await app.request('/api/auth/login', json(loginBody('web')));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ is_new_user: true, status: 'active' });
    for (const [name, value] of [
      [SESSION_COOKIE_NAME, 'jwt-1'],
      [USER_COOKIE_NAME, '1'],
    ] as const) {
      const cookie = setCookie(response, name);
      expect(cookie?.value).toBe(value);
      expect(cookie?.attributes).toEqual(
        expect.arrayContaining([
          `Max-Age=${LOGIN_SESSION_TTL_SECONDS}`,
          'Path=/api',
          'HttpOnly',
          'Secure',
          'SameSite=Strict',
        ]),
      );
    }
  });

  it('検証の失敗は 400（invalid_authorization）、形式の誤りは 400（validation_error）', async () => {
    const { app } = setup();
    const invalid = await app.request('/api/auth/login', json(loginBody('web', 'bad-code')));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ message: 'invalid_authorization' });
    const malformed = await app.request('/api/auth/login', json({ ...loginBody('web'), provider: 'facebook' }));
    expect(malformed.status).toBe(400);
    expect(await malformed.json()).toMatchObject({ message: 'validation_error' });
  });

  it('認可サーバーで検証できない・会員 ID が違えば 503 にし、ログイン状態を保存しない', async () => {
    for (const issued of ['forged', 'jwt-99']) {
      const auth = fakeAuthDeps();
      auth.authorizationServer = { ...auth.authorizationServer, issue: () => Promise.resolve(issued) };
      const { app, lines } = testApp({ auth, authenticate: undefined });
      expect((await app.request('/api/auth/login', json(loginBody('ios')))).status).toBe(503);
      expect(auth.sessionCache.liveKeys()).toEqual([]);
      if (issued === 'jwt-99') expect(lines.some((line) => line.message === 'auth_server_member_mismatch')).toBe(true);
    }
  });
});

describe('ログインと退会が重なったとき', () => {
  it('認可サーバーを待つ間に退会していたら、ログイン状態を残さず 401', async () => {
    const { app, auth } = setup();
    await app.request('/api/auth/login', json(loginBody('ios')));
    await app.request('/api/auth/logout', { method: 'POST', headers: BEARER });
    auth.authorizationServer = {
      ...auth.authorizationServer,
      issue: (userId) => {
        // ほかの端末で退会した
        auth.store.deleteUser(userId);
        return Promise.resolve(`jwt-${userId}`);
      },
    };
    const { app: racing } = testApp({ auth, authenticate: undefined });
    const response = await racing.request('/api/auth/login', json(loginBody('ios')));
    expect(response.status).toBe(401);
    expect(auth.sessionCache.liveKeys()).toEqual([]);
  });
});

describe('ログイン状態の認証', () => {
  it('スマホは Bearer の JWT と X-User-Id の組で、ログイン状態があれば通す（JWT の有効期限は見ない）', async () => {
    const { app, clock } = setup();
    await app.request('/api/auth/login', json(loginBody('ios')));
    expect((await app.request('/api/auth/me', { headers: BEARER })).status).toBe(200);

    // JWT の有効期限（30 分）を過ぎても、ログイン状態があれば使える
    clock.now = new Date(clock.now.getTime() + 2 * 60 * 60 * 1000);
    expect((await app.request('/api/auth/me', { headers: BEARER })).status).toBe(200);
  });

  it('組が無い・ユーザー ID と JWT の組が違う・ログイン状態が無いなら 401', async () => {
    const { app } = setup();
    expect((await app.request('/api/auth/me', { headers: BEARER })).status).toBe(401);
    await app.request('/api/auth/login', json(loginBody('ios')));

    for (const headers of [
      {} as Record<string, string>,
      { Authorization: 'Bearer jwt-1' },
      { ...BEARER, 'X-User-Id': 'abc' },
      { ...BEARER, 'X-User-Id': '0' },
      // ほかのユーザーの ID を送っても、組が一致しないので通らない
      { ...BEARER, 'X-User-Id': '2' },
      { ...BEARER, Authorization: 'Bearer jwt-2' },
    ]) {
      const response = await app.request('/api/auth/me', { headers });
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ message: 'unauthenticated' });
    }
  });

  it('使うたびに保持期間を延ばし、使わないまま期限を過ぎたら 401', async () => {
    const { app, auth, clock } = setup();
    await app.request('/api/auth/login', json(loginBody('ios')));
    const [key] = auth.sessionCache.liveKeys();
    const expiresAt = () => auth.sessionCache.entries.get(key!)!.expiresAt;
    const loggedInAt = clock.now.getTime();

    // 前に延ばしてから 1 日たつまでは延ばさない（キャッシュを毎回書き換えない）
    clock.now = new Date(loggedInAt + 12 * 60 * 60 * 1000);
    await app.request('/api/auth/me', { headers: BEARER });
    expect(expiresAt()).toBe(loggedInAt + TTL_MS);

    clock.now = new Date(loggedInAt + 2 * DAY_MS);
    await app.request('/api/auth/me', { headers: BEARER });
    expect(expiresAt()).toBe(clock.now.getTime() + TTL_MS);

    clock.now = new Date(expiresAt());
    expect((await app.request('/api/auth/me', { headers: BEARER })).status).toBe(401);
  });

  it('キャッシュが使えなければ 503', async () => {
    const { app, auth } = setup();
    await app.request('/api/auth/login', json(loginBody('ios')));
    auth.sessionCache.failure = new ExternalServiceError('valkey');
    expect((await app.request('/api/auth/me', { headers: BEARER })).status).toBe(503);
  });

  it('Web はクッキーで送り、GET 以外は X-Requested-With と Web アプリのオリジンを確かめる', async () => {
    const { app } = setup();
    await app.request('/api/auth/login', json(loginBody('web')));
    expect((await app.request('/api/auth/me', { headers: WEB_COOKIE })).status).toBe(200);

    const body = { region: 'tokyo', temperature_tendency: 'normal', lifestyle: null, version: 0 };
    const noHeader = await app.request(
      '/api/settings/update',
      json(body, { ...WEB_COOKIE, Origin: WEB_ORIGIN }, 'PUT'),
    );
    expect(noHeader.status).toBe(403);
    const otherOrigin = await app.request(
      '/api/settings/update',
      json(body, { ...WEB_COOKIE, Origin: 'https://evil.example.test', 'X-Requested-With': 'XMLHttpRequest' }, 'PUT'),
    );
    expect(otherOrigin.status).toBe(403);
    const ok = await app.request(
      '/api/settings/update',
      json(body, { ...WEB_COOKIE, Origin: WEB_ORIGIN, 'X-Requested-With': 'XMLHttpRequest' }, 'PUT'),
    );
    expect(ok.status).toBe(200);
  });

  it('Web の使えないクッキーは 401 にして消し、保持期間を延ばしたらクッキーの期限も延ばす', async () => {
    const { app, clock } = setup();
    for (const cookie of [`${SESSION_COOKIE_NAME}=unknown; ${USER_COOKIE_NAME}=1`, `${SESSION_COOKIE_NAME}=jwt-1`]) {
      const unusable = await app.request('/api/auth/me', { headers: { Cookie: cookie } });
      expect(unusable.status).toBe(401);
      for (const name of [SESSION_COOKIE_NAME, USER_COOKIE_NAME]) {
        expect(setCookie(unusable, name)?.attributes).toEqual(expect.arrayContaining(['Max-Age=0', 'Path=/api']));
      }
    }

    await app.request('/api/auth/login', json(loginBody('web')));
    expect(setCookie(await app.request('/api/auth/me', { headers: WEB_COOKIE }), SESSION_COOKIE_NAME)).toBeNull();
    clock.now = new Date(clock.now.getTime() + 2 * DAY_MS);
    const extended = await app.request('/api/auth/me', { headers: WEB_COOKIE });
    expect(setCookie(extended, SESSION_COOKIE_NAME)?.value).toBe('jwt-1');
    expect(setCookie(extended, USER_COOKIE_NAME)?.value).toBe('1');
  });
});

describe('POST /api/auth/logout・GET /api/auth/me', () => {
  it('ログイン中のプロバイダーとアバターを返し、ログアウトでログイン状態を消す', async () => {
    const { app, auth } = setup();
    await app.request('/api/auth/login', json(loginBody('ios')));

    const me = await app.request('/api/auth/me', { headers: BEARER });
    expect(await me.json()).toEqual({
      login_provider: 'google',
      avatar_url: 'https://avatar.example.test/g1.png',
      status: 'active',
    });

    const logout = await app.request('/api/auth/logout', { method: 'POST', headers: BEARER });
    expect(logout.status).toBe(200);
    expect(await logout.json()).toEqual({ message: 'SUCCESS' });
    expect(auth.sessionCache.liveKeys()).toEqual([]);
    expect((await app.request('/api/auth/me', { headers: BEARER })).status).toBe(401);
  });

  it('Web のログアウトはクッキーを消す', async () => {
    const { app } = setup();
    await app.request('/api/auth/login', json(loginBody('web')));
    const logout = await app.request('/api/auth/logout', {
      method: 'POST',
      headers: { ...WEB_COOKIE, Origin: WEB_ORIGIN, 'X-Requested-With': 'XMLHttpRequest' },
    });
    expect(logout.status).toBe(200);
    for (const name of [SESSION_COOKIE_NAME, USER_COOKIE_NAME]) {
      expect(setCookie(logout, name)?.attributes).toEqual(expect.arrayContaining(['Max-Age=0', 'Path=/api']));
    }
  });
});
