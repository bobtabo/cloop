import { describe, expect, it } from 'vitest';

import { USER_SESSION_TTL_DAYS } from '../../domain/user/entity/user-session';
import { fakeAuthDeps } from '../../test/auth-fakes';
import { testApp } from '../../test/helpers';
import { SESSION_COOKIE_NAME } from '../http/session-cookie';

const WEB_ORIGIN = 'https://web.example.test';
const DAY_MS = 24 * 60 * 60 * 1000;

const loginBody = (platform: 'web' | 'ios', code = 'code-g1') => ({
  provider: 'google',
  platform,
  code,
  code_verifier: 'verifier',
  redirect_uri: 'http://localhost:3000/auth/callback/google',
  nonce: 'nonce',
});

const json = (body: unknown, headers: Record<string, string> = {}, method = 'POST') => ({
  method,
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

/** ログイン状態の認証で組んだアプリ（時刻は動かせる）。 */
function setup() {
  const auth = fakeAuthDeps();
  const clock = { now: new Date('2026-12-26T10:00:00+09:00') };
  const { app, lines } = testApp({ auth, authenticate: undefined, now: () => clock.now });
  return { app, auth, lines, clock };
}

/** Set-Cookie のログイン状態のクッキーの値と属性。 */
function sessionCookie(response: Response) {
  const header = response.headers.getSetCookie().find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!header) return null;
  const [pair, ...attributes] = header.split(';').map((part) => part.trim());
  return { value: decodeURIComponent(pair!.slice(SESSION_COOKIE_NAME.length + 1)), attributes };
}

describe('POST /api/auth/login', () => {
  it('スマホは本文で JWT を返し、ログイン状態を保存する（クッキーは使わない）', async () => {
    const { app, auth, lines } = setup();
    const response = await app.request('/api/auth/login', json(loginBody('ios')));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ access_token: 'jwt-1', is_new_user: true });
    expect(sessionCookie(response)).toBeNull();
    expect(auth.store.sessions).toHaveLength(1);
    expect(auth.store.sessions[0]).toMatchObject({ userId: 1, provider: 'google' });
    // JWT そのものは保存しない
    expect(auth.store.sessions[0]!.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(lines.find((line) => line.message === 'login')).toMatchObject({ user_id: 1, is_new_user: true });

    const again = await app.request('/api/auth/login', json(loginBody('ios')));
    expect(await again.json()).toEqual({ access_token: 'jwt-1', is_new_user: false });
    // 認可サーバーが同じ JWT を返したら、ログイン状態は 1 つにまとめる
    expect(auth.store.sessions).toHaveLength(1);
  });

  it('Web は JWT を HttpOnly のクッキーで返し、本文には含めない', async () => {
    const { app } = setup();
    const response = await app.request('/api/auth/login', json(loginBody('web')));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ is_new_user: true });
    const cookie = sessionCookie(response);
    expect(cookie?.value).toBe('jwt-1');
    expect(cookie?.attributes).toEqual(
      expect.arrayContaining([
        `Max-Age=${USER_SESSION_TTL_DAYS * 24 * 60 * 60}`,
        'Path=/api',
        'HttpOnly',
        'Secure',
        'SameSite=Strict',
      ]),
    );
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
      expect(auth.store.sessions).toEqual([]);
      if (issued === 'jwt-99') expect(lines.some((line) => line.message === 'auth_server_member_mismatch')).toBe(true);
    }
  });
});

describe('ログイン状態の認証', () => {
  it('スマホは Bearer の JWT で、ログイン状態があれば通す（JWT の有効期限は見ない）', async () => {
    const { app, clock } = setup();
    await app.request('/api/auth/login', json(loginBody('ios')));
    const bearer = { Authorization: 'Bearer jwt-1' };
    expect((await app.request('/api/auth/me', { headers: bearer })).status).toBe(200);

    // JWT の有効期限（30 分）を過ぎても、ログイン状態があれば使える
    clock.now = new Date(clock.now.getTime() + 2 * 60 * 60 * 1000);
    expect((await app.request('/api/auth/me', { headers: bearer })).status).toBe(200);
  });

  it('JWT が無い・ログイン状態が無いなら 401', async () => {
    const { app } = setup();
    expect((await app.request('/api/auth/me')).status).toBe(401);
    const forged = await app.request('/api/auth/me', { headers: { Authorization: 'Bearer jwt-1' } });
    expect(forged.status).toBe(401);
    expect(await forged.json()).toEqual({ message: 'unauthenticated' });
  });

  it('使うたびに有効期限を延ばし、使わないまま期限を過ぎたら 401', async () => {
    const { app, auth, clock } = setup();
    await app.request('/api/auth/login', json(loginBody('ios')));
    const bearer = { Authorization: 'Bearer jwt-1' };
    const loggedInAt = clock.now.getTime();

    // 前に延ばしてから 1 日たつまでは延ばさない（DB を毎回更新しない）
    clock.now = new Date(loggedInAt + 12 * 60 * 60 * 1000);
    await app.request('/api/auth/me', { headers: bearer });
    expect(auth.store.sessions[0]!.expiresAt.getTime()).toBe(loggedInAt + USER_SESSION_TTL_DAYS * DAY_MS);

    clock.now = new Date(loggedInAt + 2 * DAY_MS);
    await app.request('/api/auth/me', { headers: bearer });
    expect(auth.store.sessions[0]!.expiresAt.getTime()).toBe(clock.now.getTime() + USER_SESSION_TTL_DAYS * DAY_MS);

    clock.now = new Date(auth.store.sessions[0]!.expiresAt.getTime());
    expect((await app.request('/api/auth/me', { headers: bearer })).status).toBe(401);
  });

  it('Web はクッキーで送り、GET 以外は X-Requested-With と Web アプリのオリジンを確かめる', async () => {
    const { app } = setup();
    await app.request('/api/auth/login', json(loginBody('web')));
    const cookie = { Cookie: `${SESSION_COOKIE_NAME}=jwt-1` };
    expect((await app.request('/api/auth/me', { headers: cookie })).status).toBe(200);

    const body = { region: 'tokyo', temperature_tendency: 'normal', lifestyle: null, version: 0 };
    const noHeader = await app.request('/api/settings/update', json(body, { ...cookie, Origin: WEB_ORIGIN }, 'PUT'));
    expect(noHeader.status).toBe(403);
    const otherOrigin = await app.request(
      '/api/settings/update',
      json(body, { ...cookie, Origin: 'https://evil.example.test', 'X-Requested-With': 'XMLHttpRequest' }, 'PUT'),
    );
    expect(otherOrigin.status).toBe(403);
    const ok = await app.request(
      '/api/settings/update',
      json(body, { ...cookie, Origin: WEB_ORIGIN, 'X-Requested-With': 'XMLHttpRequest' }, 'PUT'),
    );
    expect(ok.status).toBe(200);
  });

  it('Web の使えないクッキーは 401 にして消し、期限を延ばしたらクッキーの期限も延ばす', async () => {
    const { app, clock } = setup();
    const unknown = await app.request('/api/auth/me', { headers: { Cookie: `${SESSION_COOKIE_NAME}=unknown` } });
    expect(unknown.status).toBe(401);
    expect(sessionCookie(unknown)?.attributes).toEqual(expect.arrayContaining(['Max-Age=0', 'Path=/api']));

    await app.request('/api/auth/login', json(loginBody('web')));
    const cookie = { Cookie: `${SESSION_COOKIE_NAME}=jwt-1` };
    expect(sessionCookie(await app.request('/api/auth/me', { headers: cookie }))).toBeNull();
    clock.now = new Date(clock.now.getTime() + 2 * DAY_MS);
    expect(sessionCookie(await app.request('/api/auth/me', { headers: cookie }))?.value).toBe('jwt-1');
  });
});

describe('POST /api/auth/logout・GET /api/auth/me', () => {
  it('ログイン中のプロバイダーとアバターを返し、ログアウトでログイン状態を消す', async () => {
    const { app, auth } = setup();
    await app.request('/api/auth/login', json(loginBody('ios')));
    const bearer = { Authorization: 'Bearer jwt-1' };

    const me = await app.request('/api/auth/me', { headers: bearer });
    expect(await me.json()).toEqual({ login_provider: 'google', avatar_url: 'https://avatar.example.test/g1.png' });

    const logout = await app.request('/api/auth/logout', { method: 'POST', headers: bearer });
    expect(logout.status).toBe(200);
    expect(await logout.json()).toEqual({ message: 'SUCCESS' });
    expect(auth.store.sessions).toEqual([]);
    expect((await app.request('/api/auth/me', { headers: bearer })).status).toBe(401);
  });

  it('Web のログアウトはクッキーを消す', async () => {
    const { app } = setup();
    await app.request('/api/auth/login', json(loginBody('web')));
    const logout = await app.request('/api/auth/logout', {
      method: 'POST',
      headers: { Cookie: `${SESSION_COOKIE_NAME}=jwt-1`, Origin: WEB_ORIGIN, 'X-Requested-With': 'XMLHttpRequest' },
    });
    expect(logout.status).toBe(200);
    expect(sessionCookie(logout)?.attributes).toEqual(expect.arrayContaining(['Max-Age=0', 'Path=/api']));
  });
});
