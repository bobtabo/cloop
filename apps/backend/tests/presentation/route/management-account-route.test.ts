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

const loginBody = (email: string) => ({
  code: `code-${email}`,
  code_verifier: 'verifier',
  redirect_uri: 'http://localhost:3001/auth/callback',
  nonce: 'nonce',
});

function setup() {
  const now = () => new Date('2026-06-01T00:00:00Z');
  const admin = fakeAdminDeps();
  const administrator = admin.accounts.add('boss@example.test', 'administrator', 'active');
  const operator = admin.accounts.add('ope@example.test', 'operator', 'active');
  const pending = admin.accounts.add('new@example.test');
  const { app } = testApp({ authenticate: undefined, auth: fakeAuthDeps(now), admin, now });
  const login = async (email: string) => {
    const response = await app.request('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginBody(email)),
    });
    const cookies = response.headers.getSetCookie().map((cookie) => cookie.split(';')[0]);
    return { Cookie: cookies.join('; ') };
  };
  const approve = async (cookie: Record<string, string>, id: number, result: string, headers = CSRF) =>
    app.request(`/api/admin/accounts/${id}/approvals/store`, {
      method: 'POST',
      headers: { ...cookie, ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ result }),
    });
  return { app, admin, administrator, operator, pending, login, approve };
}

describe('GET /api/admin/accounts', () => {
  it('Administrator には、利用状態で絞ったアカウントを、登録の新しい順にページで返す', async () => {
    const { app, login } = setup();
    const cookie = await login('boss@example.test');
    const all = await app.request('/api/admin/accounts?limit=2', { headers: cookie });
    expect(all.status).toBe(200);
    const body = (await all.json()) as { data: { email: string }[]; pager: unknown };
    expect(body.data.map((account) => account.email)).toEqual(['new@example.test', 'ope@example.test']);
    expect(body.pager).toEqual({ current_page: 1, last_page: 2, per_page: 2, total: 3 });
    const pending = await app.request('/api/admin/accounts?status=pending', { headers: cookie });
    expect(await pending.json()).toEqual({
      data: [
        {
          id: 3,
          email: 'new@example.test',
          name: null,
          avatar_url: null,
          role: 'guest',
          status: 'pending',
          created_at: '2026-01-01T09:02:00+09:00',
          last_login_at: null,
        },
      ],
      pager: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    });
  });

  it('Operator・Guest は 403（insufficient_role）、ログインしていなければ 401、誤った値は 400', async () => {
    const { app, login } = setup();
    for (const email of ['ope@example.test', 'new@example.test']) {
      const response = await app.request('/api/admin/accounts', { headers: await login(email) });
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ message: 'insufficient_role' });
    }
    expect((await app.request('/api/admin/accounts')).status).toBe(401);
    const invalid = await app.request('/api/admin/accounts?status=unknown', {
      headers: await login('boss@example.test'),
    });
    expect(invalid.status).toBe(400);
  });

  it('権限を外された Administrator は、ログインしたままでも 403', async () => {
    const { app, admin, administrator, login } = setup();
    const cookie = await login('boss@example.test');
    admin.accounts.byId(administrator.requiredId)!.role = 'operator';
    expect((await app.request('/api/admin/accounts', { headers: cookie })).status).toBe(403);
  });
});

describe('POST /api/admin/accounts/{id}/approvals/store', () => {
  it('承認すると operator・利用中にし、承認者・日時・結果・操作した場所を記録する', async () => {
    const { admin, pending, login, approve } = setup();
    const response = await approve(await login('boss@example.test'), pending.requiredId, 'approved');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: 3, role: 'operator', status: 'active' });
    expect(admin.approvals.rows).toEqual([
      expect.objectContaining({
        managementAccountId: 3,
        result: 'approved',
        approverAccountId: 1,
        channel: 'admin_site',
        decidedAt: new Date('2026-06-01T00:00:00Z'),
      }),
    ]);
  });

  it('拒否すると rejected にし、拒否されたアカウントはログインできない', async () => {
    const { app, pending, login, approve } = setup();
    const response = await approve(await login('boss@example.test'), pending.requiredId, 'rejected');
    expect(await response.json()).toMatchObject({ role: 'guest', status: 'rejected' });
    const relogin = await app.request('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginBody('new@example.test')),
    });
    expect(relogin.status).toBe(403);
  });

  it('決まった申請は 409（already_decided）、無いアカウントは 404', async () => {
    const { pending, operator, login, approve } = setup();
    const cookie = await login('boss@example.test');
    await approve(cookie, pending.requiredId, 'approved');
    for (const id of [pending.requiredId, operator.requiredId]) {
      const again = await approve(cookie, id, 'rejected');
      expect(again.status).toBe(409);
      expect(await again.json()).toEqual({ message: 'already_decided' });
    }
    expect((await approve(cookie, 99, 'approved')).status).toBe(404);
  });

  it('Administrator 以外は 403、CSRF 対策のヘッダーが無ければ 403、誤った結果は 400', async () => {
    const { admin, pending, login, approve } = setup();
    const operator = await approve(await login('ope@example.test'), pending.requiredId, 'approved');
    expect(operator.status).toBe(403);
    expect(await operator.json()).toEqual({ message: 'insufficient_role' });
    const cookie = await login('boss@example.test');
    expect((await approve(cookie, pending.requiredId, 'approved', { 'X-Requested-With': '', Origin: '' })).status).toBe(
      403,
    );
    expect((await approve(cookie, pending.requiredId, 'maybe')).status).toBe(400);
    expect(admin.accounts.byId(pending.requiredId)!.status).toBe('pending');
  });
});
