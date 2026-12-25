import { describe, expect, it } from 'vitest';

import { fakeAuthDeps, fakeAuthServer } from '../../test/auth-fakes';
import { testApp } from '../../test/helpers';
import { jwtAuthenticator } from '../middleware/authenticate';
import { REFRESH_COOKIE_NAME } from './auth';

const WEB_ORIGIN = 'https://web.example.test';

const loginBody = (platform: 'web' | 'ios', code = 'code-g1') => ({
  provider: 'google',
  platform,
  code,
  code_verifier: 'verifier',
  redirect_uri: 'http://localhost:3000/auth/callback/google',
  nonce: 'nonce',
});

const json = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

/** JWT の認証（認可サーバーの偽物）で組んだアプリ。 */
function setup() {
  const auth = fakeAuthDeps();
  const { app, lines } = testApp({ auth, authenticate: jwtAuthenticator(fakeAuthServer) });
  return { app, auth, lines };
}

/** Set-Cookie のリフレッシュトークンの値と属性。 */
function refreshCookie(response: Response) {
  const header = response.headers.getSetCookie().find((c) => c.startsWith(`${REFRESH_COOKIE_NAME}=`));
  if (!header) return null;
  const [pair, ...attributes] = header.split(';').map((part) => part.trim());
  return { value: decodeURIComponent(pair!.slice(REFRESH_COOKIE_NAME.length + 1)), attributes };
}

describe('POST /api/auth/login', () => {
  it('Web はリフレッシュトークンを HttpOnly のクッキーで返し、本文には含めない', async () => {
    const { app } = setup();
    const response = await app.request('/api/auth/login', json(loginBody('web')));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ access_token: 'jwt-1', is_new_user: true });
    const cookie = refreshCookie(response);
    expect(cookie?.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(cookie?.attributes).toEqual(
      expect.arrayContaining(['Max-Age=2592000', 'Path=/api/auth', 'HttpOnly', 'Secure', 'SameSite=Strict']),
    );
  });

  it('スマホは本文でリフレッシュトークンを返す（クッキーは使わない）', async () => {
    const { app } = setup();
    await app.request('/api/auth/login', json(loginBody('ios')));
    const response = await app.request('/api/auth/login', json(loginBody('ios')));
    const body = (await response.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ access_token: 'jwt-1', is_new_user: false });
    expect(typeof body.refresh_token).toBe('string');
    expect(refreshCookie(response)).toBeNull();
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
});

describe('POST /api/auth/refresh', () => {
  it('スマホは本文で送り、新しいリフレッシュトークンを本文で受け取る', async () => {
    const { app } = setup();
    const login = (await (await app.request('/api/auth/login', json(loginBody('ios')))).json()) as {
      refresh_token: string;
    };
    const response = await app.request('/api/auth/refresh', json({ refresh_token: login.refresh_token }));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { access_token: string; refresh_token: string };
    expect(body.access_token).toBe('jwt-1');
    expect(body.refresh_token).not.toBe(login.refresh_token);
  });

  it('Web はクッキーで送り、X-Requested-With と Web アプリのオリジンを確かめる', async () => {
    const { app } = setup();
    const cookie = refreshCookie(await app.request('/api/auth/login', json(loginBody('web'))))!.value;
    const headers = { Cookie: `${REFRESH_COOKIE_NAME}=${cookie}`, Origin: WEB_ORIGIN };

    const noHeader = await app.request('/api/auth/refresh', json({}, headers));
    expect(noHeader.status).toBe(403);
    const otherOrigin = await app.request(
      '/api/auth/refresh',
      json({}, { ...headers, Origin: 'https://evil.example.test', 'X-Requested-With': 'XMLHttpRequest' }),
    );
    expect(otherOrigin.status).toBe(403);

    const response = await app.request(
      '/api/auth/refresh',
      json({}, { ...headers, 'X-Requested-With': 'XMLHttpRequest' }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ access_token: 'jwt-1' });
    const next = refreshCookie(response);
    expect(next?.value).toBeTruthy();
    expect(next?.value).not.toBe(cookie);
  });

  it('使えないトークンは 401 にし、Web のクッキーを消す', async () => {
    const { app } = setup();
    const response = await app.request(
      '/api/auth/refresh',
      json({}, { Cookie: `${REFRESH_COOKIE_NAME}=unknown`, Origin: WEB_ORIGIN, 'X-Requested-With': 'XMLHttpRequest' }),
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ message: 'unauthenticated' });
    expect(refreshCookie(response)?.attributes).toEqual(expect.arrayContaining(['Max-Age=0']));

    const none = await app.request('/api/auth/refresh', json({}));
    expect(none.status).toBe(401);
  });
});

describe('POST /api/auth/logout・GET /api/auth/me', () => {
  it('ログイン中のプロバイダーとアバターを返し、ログアウトでリフレッシュトークンを無効にする', async () => {
    const { app } = setup();
    const login = (await (await app.request('/api/auth/login', json(loginBody('ios')))).json()) as {
      access_token: string;
      refresh_token: string;
    };
    const bearer = { Authorization: `Bearer ${login.access_token}` };

    const me = await app.request('/api/auth/me', { headers: bearer });
    expect(me.status).toBe(200);
    expect(await me.json()).toEqual({ login_provider: 'google', avatar_url: 'https://avatar.example.test/g1.png' });

    const logout = await app.request('/api/auth/logout', json({ refresh_token: login.refresh_token }, bearer));
    expect(logout.status).toBe(200);
    expect(await logout.json()).toEqual({ message: 'SUCCESS' });
    const refresh = await app.request('/api/auth/refresh', json({ refresh_token: login.refresh_token }));
    expect(refresh.status).toBe(401);
  });

  it('Web のログアウトはクッキーのトークンを無効にし、クッキーを消す', async () => {
    const { app, auth } = setup();
    const response = await app.request('/api/auth/login', json(loginBody('web')));
    const { access_token } = (await response.json()) as { access_token: string };
    const cookie = refreshCookie(response)!.value;
    const logout = await app.request(
      '/api/auth/logout',
      json({}, { Authorization: `Bearer ${access_token}`, Cookie: `${REFRESH_COOKIE_NAME}=${cookie}` }),
    );
    expect(logout.status).toBe(200);
    expect(refreshCookie(logout)?.attributes).toEqual(expect.arrayContaining(['Max-Age=0', 'Path=/api/auth']));
    expect(auth.refreshTokens.rows[0]!.revokedAt).not.toBeNull();
  });

  it('JWT が無い・無効なら 401', async () => {
    const { app } = setup();
    expect((await app.request('/api/auth/me')).status).toBe(401);
    expect((await app.request('/api/auth/me', { headers: { Authorization: 'Bearer forged' } })).status).toBe(401);
    expect((await app.request('/api/auth/logout', json({}))).status).toBe(401);
  });
});
