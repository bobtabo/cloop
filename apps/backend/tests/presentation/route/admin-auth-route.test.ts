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
  const { app } = testApp({ authenticate: undefined, auth: fakeAuthDeps(now), admin, now });
  const login = async (email = ADMIN_EMAIL) => {
    const response = await app.request('/api/admin/auth/login', post(loginBody(`code-${email}`)));
    const token = setCookie(response, ADMIN_SESSION_COOKIE_NAME)!.value;
    const id = setCookie(response, ADMIN_ID_COOKIE_NAME)!.value;
    return { response, cookie: { Cookie: `${ADMIN_SESSION_COOKIE_NAME}=${token}; ${ADMIN_ID_COOKIE_NAME}=${id}` } };
  };
  return { app, admin, login, advance: (ms: number) => (current = new Date(current.getTime() + ms)) };
}

const PENDING_ME = {
  name: '管理 太郎',
  avatar_url: 'https://avatar.example.test/admin.png',
  role: 'guest',
  status: 'pending',
};

describe('POST /api/admin/auth/login', () => {
  it('初めてのアカウントは guest・利用申請中で登録し、ログイン状態をクッキーで返し、利用申請を通知する', async () => {
    const { admin, login } = setup();
    const { response } = await login();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(PENDING_ME);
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
    expect(admin.accounts.rows[0]).toMatchObject({
      googleUserId: `google-${ADMIN_EMAIL}`,
      email: ADMIN_EMAIL,
      name: '管理 太郎',
      role: 'guest',
      status: 'pending',
      lastLoginAt: new Date('2026-06-01T00:00:00Z'),
    });
    expect(admin.jobQueue.approvalMessages).toEqual([
      { kind: 'approval_request', accountId: 1, requestId: expect.any(String) },
    ]);
  });

  it('2 回目からは登録せず、ログインを記録する（利用申請は通知しない）', async () => {
    const { admin, login } = setup();
    admin.accounts.add(ADMIN_EMAIL, 'operator', 'active');
    const { response } = await login();
    expect(await response.json()).toMatchObject({ role: 'operator', status: 'active' });
    expect(admin.accounts.rows).toHaveLength(1);
    expect(admin.accounts.rows[0]).toMatchObject({ name: '管理 太郎', lastLoginAt: new Date('2026-06-01T00:00:00Z') });
    expect(admin.jobQueue.approvalMessages).toEqual([]);
  });

  it('利用申請の通知をキューに送れなくても、ログインできる', async () => {
    const { admin, login } = setup();
    admin.jobQueue.failWith = new Error('sqs down');
    const { response } = await login();
    expect(response.status).toBe(200);
  });

  it('拒否・停止されたアカウントは 403（account_not_active）', async () => {
    const { app, admin } = setup();
    admin.accounts.add('rejected@example.test', 'guest', 'rejected');
    admin.accounts.add('suspended@example.test', 'operator', 'suspended');
    for (const email of ['rejected@example.test', 'suspended@example.test']) {
      const response = await app.request('/api/admin/auth/login', post(loginBody(`code-${email}`)));
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ message: 'account_not_active' });
      expect(setCookie(response, ADMIN_SESSION_COOKIE_NAME)).toBeNull();
    }
  });

  it('メールアドレスを確かめていないアカウント・認可コードの検証の失敗は 400、本文の誤りは 400（validation_error）', async () => {
    const { app, admin } = setup();
    for (const code of ['code-unverified', 'bad-code']) {
      const response = await app.request('/api/admin/auth/login', post(loginBody(code)));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: 'invalid_authorization' });
    }
    expect(admin.accounts.rows).toEqual([]);
    const malformed = await app.request('/api/admin/auth/login', post({ code: 'code-x' }));
    expect(malformed.status).toBe(400);
    expect(await malformed.json()).toMatchObject({ message: 'validation_error' });
  });
});

describe('GET /api/admin/auth/me', () => {
  it('ログイン中のアカウントの権限・利用状態を、DB から読んで返す', async () => {
    const { app, admin, login } = setup();
    const { cookie } = await login();
    const response = await app.request('/api/admin/auth/me', { headers: cookie });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(PENDING_ME);
    admin.accounts.byId(1)!.approve(new Date());
    const approved = await app.request('/api/admin/auth/me', { headers: cookie });
    expect(await approved.json()).toMatchObject({ role: 'operator', status: 'active' });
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

  it('拒否・停止されたら 401 にし、ログイン状態を消す', async () => {
    const { app, admin, login } = setup();
    const { cookie } = await login();
    admin.accounts.byId(1)!.reject(new Date());
    const response = await app.request('/api/admin/auth/me', { headers: cookie });
    expect(response.status).toBe(401);
    admin.accounts.byId(1)!.status = 'pending';
    expect((await app.request('/api/admin/auth/me', { headers: cookie })).status).toBe(401);
  });

  it('アカウントが消えたら 401', async () => {
    const { app, admin, login } = setup();
    const { cookie } = await login();
    admin.accounts.remove(1);
    expect((await app.request('/api/admin/auth/me', { headers: cookie })).status).toBe(401);
  });
});

describe('GET /api/admin/auth/me（DB の失敗）', () => {
  it('DB が一時的に失敗しても、ログイン状態は消さない', async () => {
    const { app, admin, login } = setup();
    const { cookie } = await login();
    const findById = admin.accounts.findById.bind(admin.accounts);
    admin.accounts.findById = () => Promise.reject(new Error('db down'));
    const failed = await app.request('/api/admin/auth/me', { headers: cookie });
    expect(failed.status).toBe(500);
    expect(setCookie(failed, ADMIN_SESSION_COOKIE_NAME)).toBeNull();
    admin.accounts.findById = findById;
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
