/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { fakeAdminDeps } from '../../helpers/admin-fakes';
import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { testApp } from '../../helpers/test-helpers';

const WEB_ORIGIN = 'https://web.example.test';
const CSRF = { 'X-Requested-With': 'XMLHttpRequest', Origin: WEB_ORIGIN };

function setup() {
  const clock = { now: new Date('2026-06-01T00:00:00Z') };
  const now = () => clock.now;
  const auth = fakeAuthDeps(now);
  const admin = fakeAdminDeps();
  admin.accounts.add('ope@example.test', 'operator', 'active');
  admin.accounts.add('new@example.test');
  const { app } = testApp({ authenticate: undefined, auth, admin, now });
  const adminLogin = async (email: string) => {
    const response = await app.request('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: `code-${email}`,
        code_verifier: 'verifier',
        redirect_uri: 'http://localhost:3001/auth/callback',
        nonce: 'nonce',
      }),
    });
    return {
      Cookie: response.headers
        .getSetCookie()
        .map((cookie) => cookie.split(';')[0])
        .join('; '),
    };
  };
  // スマホアプリの利用者としてログインし、API に使うヘッダーを返す
  const userLogin = async (name: string) => {
    const response = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: 'google',
        platform: 'ios',
        code: `code-${name}`,
        code_verifier: 'verifier',
        redirect_uri: 'http://localhost:3001/auth/callback/google',
        nonce: 'nonce',
      }),
    });
    const body = (await response.json()) as { access_token: string; user_id: number; status: string };
    return { body, headers: { Authorization: `Bearer ${body.access_token}`, 'X-User-Id': String(body.user_id) } };
  };
  const send = async (cookie: Record<string, string>, method: string, path: string, body?: unknown) =>
    app.request(`/api${path}`, {
      method,
      headers: { ...cookie, ...CSRF, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { app, auth, admin, clock, adminLogin, userLogin, send };
}

describe('GET /api/admin/users', () => {
  it('利用者を登録の新しい順に、連携・地域・利用状態・件数つきで返し、キーワード・利用状態で絞る', async () => {
    const { app, clock, adminLogin, userLogin, send } = setup();
    await userLogin('alice');
    clock.now = new Date('2026-06-02T00:00:00Z');
    await userLogin('bob');
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/users/1/suspension/store', { reason: '規約違反' });
    const response = await app.request('/api/admin/users', { headers: cookie });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        {
          id: 2,
          providers: [{ provider: 'google', email: 'bob@example.test', last_login_at: '2026-06-02T09:00:00+09:00' }],
          region: null,
          status: 'active',
          created_at: '2026-06-02T09:00:00+09:00',
          last_login_at: '2026-06-02T09:00:00+09:00',
        },
        {
          id: 1,
          providers: [{ provider: 'google', email: 'alice@example.test', last_login_at: '2026-06-01T09:00:00+09:00' }],
          region: null,
          status: 'suspended',
          created_at: '2026-06-01T09:00:00+09:00',
          last_login_at: '2026-06-01T09:00:00+09:00',
        },
      ],
      pager: { current_page: 1, last_page: 1, per_page: 10, total: 2 },
      counts: { all: 2, active: 1, suspended: 1 },
    });
    const byEmail = (await (await app.request('/api/admin/users?keyword=ali', { headers: cookie })).json()) as {
      data: { id: number }[];
      counts: unknown;
    };
    expect(byEmail.data.map((user) => user.id)).toEqual([1]);
    expect(byEmail.counts).toEqual({ all: 1, active: 0, suspended: 1 });
    const byId = (await (await app.request('/api/admin/users?keyword=2', { headers: cookie })).json()) as {
      data: { id: number }[];
    };
    expect(byId.data.map((user) => user.id)).toEqual([2]);
    const suspended = (await (await app.request('/api/admin/users?status=suspended', { headers: cookie })).json()) as {
      data: { id: number }[];
    };
    expect(suspended.data.map((user) => user.id)).toEqual([1]);
  });

  it('Guest は 403（insufficient_role）、ログインしていなければ 401', async () => {
    const { app, adminLogin } = setup();
    const guest = await app.request('/api/admin/users', { headers: await adminLogin('new@example.test') });
    expect(guest.status).toBe(403);
    expect((await app.request('/api/admin/users')).status).toBe(401);
  });
});

describe('利用停止・停止解除', () => {
  it('利用停止すると理由・操作した人を記録し、ログイン状態を消し、ほかの API を 403 にする（ログイン・me・退会は使える）', async () => {
    const { app, admin, adminLogin, userLogin, send } = setup();
    const { headers } = await userLogin('alice');
    expect((await app.request('/api/settings', { headers })).status).toBe(200);
    const cookie = await adminLogin('ope@example.test');
    const response = await send(cookie, 'POST', '/admin/users/1/suspension/store', { reason: '規約違反' });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: 1,
      status: 'suspended',
      temperature_tendency: 'normal',
      lifestyle: null,
      suspension: { reason: '規約違反', suspended_at: '2026-06-01T09:00:00+09:00', staff_name: '管理 太郎' },
    });
    expect(admin.userOperations.rows).toEqual([
      expect.objectContaining({ userId: 1, operation: 'suspended', reason: '規約違反', operatorStaffId: 1 }),
    ]);
    expect((await app.request('/api/settings', { headers })).status).toBe(401);

    const again = await userLogin('alice');
    expect(again.body.status).toBe('suspended');
    const blocked = await app.request('/api/settings', { headers: again.headers });
    expect(blocked.status).toBe(403);
    expect(await blocked.json()).toEqual({ message: 'account_suspended' });
    const me = await app.request('/api/auth/me', { headers: again.headers });
    expect(await me.json()).toMatchObject({ status: 'suspended' });

    const twice = await send(cookie, 'POST', '/admin/users/1/suspension/store', { reason: '再度' });
    expect(twice.status).toBe(409);
    expect(await twice.json()).toEqual({ message: 'invalid_status' });

    const unsuspend = await send(cookie, 'DELETE', '/admin/users/1/suspension/delete');
    expect(await unsuspend.json()).toMatchObject({ status: 'active', suspension: null });
    expect((await app.request('/api/settings', { headers: again.headers })).status).toBe(200);
    const notSuspended = await send(cookie, 'DELETE', '/admin/users/1/suspension/delete');
    expect(await notSuspended.json()).toEqual({ message: 'invalid_status' });
  });

  it('理由が無ければ 400、利用者がいなければ 404', async () => {
    const { adminLogin, userLogin, send } = setup();
    await userLogin('alice');
    const cookie = await adminLogin('ope@example.test');
    expect((await send(cookie, 'POST', '/admin/users/1/suspension/store', { reason: '' })).status).toBe(400);
    expect((await send(cookie, 'POST', '/admin/users/99/suspension/store', { reason: 'x' })).status).toBe(404);
  });
});

describe('強制ログアウト・操作の履歴', () => {
  it('すべてのログイン状態を消して記録し、操作の履歴を新しい順に返す', async () => {
    const { app, clock, adminLogin, userLogin, send } = setup();
    const { headers } = await userLogin('alice');
    const cookie = await adminLogin('ope@example.test');
    const response = await send(cookie, 'DELETE', '/admin/users/1/sessions/delete');
    expect(await response.json()).toEqual({ message: 'SUCCESS' });
    expect((await app.request('/api/settings', { headers })).status).toBe(401);
    clock.now = new Date('2026-06-01T01:00:00Z');
    await send(cookie, 'POST', '/admin/users/1/suspension/store', { reason: '規約違反' });
    const operations = await app.request('/api/admin/users/1/operations', { headers: cookie });
    expect(await operations.json()).toEqual({
      data: [
        {
          id: 2,
          operation: 'suspended',
          reason: '規約違反',
          staff_name: '管理 太郎',
          operated_at: '2026-06-01T10:00:00+09:00',
        },
        {
          id: 1,
          operation: 'sessions_deleted',
          reason: null,
          staff_name: '管理 太郎',
          operated_at: '2026-06-01T09:00:00+09:00',
        },
      ],
      pager: { current_page: 1, last_page: 1, per_page: 10, total: 2 },
    });
    expect((await app.request('/api/admin/users/99/operations', { headers: cookie })).status).toBe(404);
    expect((await send(cookie, 'DELETE', '/admin/users/99/sessions/delete')).status).toBe(404);
  });
});
