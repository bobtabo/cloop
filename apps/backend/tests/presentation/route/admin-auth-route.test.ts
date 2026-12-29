/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { ADMIN_ID_COOKIE_NAME, ADMIN_SESSION_COOKIE_NAME } from '../../../src/presentation/http/admin-session-cookie';
import { ADMIN_SESSION_TTL_SECONDS } from '../../../src/presentation/http/admin-session-store';
import { SESSION_COOKIE_NAME, USER_COOKIE_NAME } from '../../../src/presentation/http/session-cookie';
import { fakeAdminDeps } from '../../helpers/admin-fakes';
import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { testApp } from '../../helpers/test-helpers';

const WEB_ORIGIN = 'https://web.example.test';
const ADMIN_EMAIL = 'admin@example.test';
const CSRF = { 'X-Requested-With': 'XMLHttpRequest', Origin: WEB_ORIGIN };

const loginBody = (code = `code-${ADMIN_EMAIL}`) => ({
  code,
  code_verifier: 'verifier',
  redirect_uri: 'http://localhost:3001/auth/callback',
  nonce: 'nonce',
});

const post = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

function setCookie(response: Response, name: string) {
  const header = response.headers.getSetCookie().find((c) => c.startsWith(`${name}=`));
  if (!header) return null;
  const [pair, ...attributes] = header.split('; ');
  return { value: pair!.slice(name.length + 1), attributes };
}

function setup() {
  let current = new Date('2026-06-01T00:00:00Z');
  const now = () => current;
  const admin = fakeAdminDeps();
  admin.admins.add(ADMIN_EMAIL);
  const { app } = testApp({ authenticate: undefined, auth: fakeAuthDeps(now), admin, now });
  const login = async () => {
    const response = await app.request('/api/admin/auth/login', post(loginBody()));
    const token = setCookie(response, ADMIN_SESSION_COOKIE_NAME)!.value;
    return { response, cookie: { Cookie: `${ADMIN_SESSION_COOKIE_NAME}=${token}; ${ADMIN_ID_COOKIE_NAME}=1` } };
  };
  return { app, admin, login, advance: (ms: number) => (current = new Date(current.getTime() + ms)) };
}

describe('POST /api/admin/auth/login', () => {
  it('登録されている管理者なら、ログイン状態をクッキーで返し、名前とアバターを返す', async () => {
    const { admin, login } = setup();
    const { response } = await login();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ name: '管理 太郎', avatar_url: 'https://avatar.example.test/admin.png' });
    const token = setCookie(response, ADMIN_SESSION_COOKIE_NAME);
    expect(token?.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(token?.attributes).toEqual(
      expect.arrayContaining([
        `Max-Age=${ADMIN_SESSION_TTL_SECONDS}`,
        'Path=/api/admin',
        'HttpOnly',
        'Secure',
        'SameSite=Strict',
      ]),
    );
    expect(setCookie(response, ADMIN_ID_COOKIE_NAME)?.value).toBe('1');
    expect(admin.admins.rows[0]).toMatchObject({ name: '管理 太郎', lastLoginAt: new Date('2026-06-01T00:00:00Z') });
  });

  it('登録されていない・メールアドレスを確かめていないアカウントは 403（account_not_active）', async () => {
    const { app } = setup();
    for (const code of ['code-other@example.test', 'code-unverified']) {
      const response = await app.request('/api/admin/auth/login', post(loginBody(code)));
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ message: 'account_not_active' });
      expect(setCookie(response, ADMIN_SESSION_COOKIE_NAME)).toBeNull();
    }
  });

  it('認可コードの検証の失敗は 400、本文の誤りは 400（validation_error）', async () => {
    const { app } = setup();
    const invalid = await app.request('/api/admin/auth/login', post(loginBody('bad-code')));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ message: 'invalid_authorization' });
    const malformed = await app.request('/api/admin/auth/login', post({ code: 'code-x' }));
    expect(malformed.status).toBe(400);
    expect(await malformed.json()).toMatchObject({ message: 'validation_error' });
  });
});

describe('GET /api/admin/auth/me', () => {
  it('ログイン中の管理者を返す', async () => {
    const { app, login } = setup();
    const { cookie } = await login();
    const response = await app.request('/api/admin/auth/me', { headers: cookie });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ name: '管理 太郎', avatar_url: 'https://avatar.example.test/admin.png' });
  });

  it('クッキーが無い・合わない・利用者のクッキーでは 401 にし、使えないクッキーは消す', async () => {
    const { app, login } = setup();
    await login();
    expect((await app.request('/api/admin/auth/me')).status).toBe(401);
    const userCookie = { Cookie: `${SESSION_COOKIE_NAME}=jwt-1; ${USER_COOKIE_NAME}=1` };
    expect((await app.request('/api/admin/auth/me', { headers: userCookie })).status).toBe(401);
    const unknown = await app.request('/api/admin/auth/me', {
      headers: { Cookie: `${ADMIN_SESSION_COOKIE_NAME}=unknown; ${ADMIN_ID_COOKIE_NAME}=1` },
    });
    expect(unknown.status).toBe(401);
    expect(setCookie(unknown, ADMIN_SESSION_COOKIE_NAME)?.attributes).toEqual(
      expect.arrayContaining(['Max-Age=0', 'Path=/api/admin']),
    );
  });

  it('使うたびに保持期間を延ばし、使わずに保持期間が過ぎたら 401', async () => {
    const { app, login, advance } = setup();
    const { cookie } = await login();
    advance(2 * 60 * 60 * 1000);
    const extended = await app.request('/api/admin/auth/me', { headers: cookie });
    expect(extended.status).toBe(200);
    expect(setCookie(extended, ADMIN_SESSION_COOKIE_NAME)).not.toBeNull();
    advance(ADMIN_SESSION_TTL_SECONDS * 1000 + 1);
    expect((await app.request('/api/admin/auth/me', { headers: cookie })).status).toBe(401);
  });

  it('管理者から外されたら 401 にし、ログイン状態を消す', async () => {
    const { app, admin, login } = setup();
    const { cookie } = await login();
    admin.admins.remove(1);
    const response = await app.request('/api/admin/auth/me', { headers: cookie });
    expect(response.status).toBe(401);
    admin.admins.add(ADMIN_EMAIL);
    expect((await app.request('/api/admin/auth/me', { headers: cookie })).status).toBe(401);
  });
});

describe('GET /api/admin/auth/me（DB の失敗）', () => {
  it('DB が一時的に失敗しても、ログイン状態は消さない', async () => {
    const { app, admin, login } = setup();
    const { cookie } = await login();
    const findById = admin.admins.findById.bind(admin.admins);
    admin.admins.findById = () => Promise.reject(new Error('db down'));
    const failed = await app.request('/api/admin/auth/me', { headers: cookie });
    expect(failed.status).toBe(500);
    expect(setCookie(failed, ADMIN_SESSION_COOKIE_NAME)).toBeNull();
    admin.admins.findById = findById;
    expect((await app.request('/api/admin/auth/me', { headers: cookie })).status).toBe(200);
  });
});

describe('POST /api/admin/auth/logout', () => {
  it('ログイン状態とクッキーを消す', async () => {
    const { app, login } = setup();
    const { cookie } = await login();
    const response = await app.request('/api/admin/auth/logout', { method: 'POST', headers: { ...cookie, ...CSRF } });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: 'SUCCESS' });
    expect(setCookie(response, ADMIN_SESSION_COOKIE_NAME)?.attributes).toEqual(
      expect.arrayContaining(['Max-Age=0', 'Path=/api/admin']),
    );
    expect((await app.request('/api/admin/auth/me', { headers: cookie })).status).toBe(401);
  });

  it('CSRF 対策のヘッダー・オリジンが無ければ 403', async () => {
    const { app, login } = setup();
    const { cookie } = await login();
    const missing = await app.request('/api/admin/auth/logout', { method: 'POST', headers: cookie });
    expect(missing.status).toBe(403);
    const otherOrigin = await app.request('/api/admin/auth/logout', {
      method: 'POST',
      headers: { ...cookie, 'X-Requested-With': 'XMLHttpRequest', Origin: 'https://evil.example.test' },
    });
    expect(otherOrigin.status).toBe(403);
  });
});
