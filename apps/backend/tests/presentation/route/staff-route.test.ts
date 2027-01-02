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
    app.request(`/api/admin/staffs/${id}/approvals/store`, {
      method: 'POST',
      headers: { ...cookie, ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ result }),
    });
  const send = async (cookie: Record<string, string>, method: string, path: string, body?: unknown) =>
    app.request(`/api${path}`, {
      method,
      headers: { ...cookie, ...CSRF, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { app, admin, administrator, operator, pending, login, approve, send };
}

describe('GET /api/admin/staffs', () => {
  it('Administrator には、利用状態で絞ったアカウントを、登録の新しい順にページで返す', async () => {
    const { app, login } = setup();
    const cookie = await login('boss@example.test');
    const all = await app.request('/api/admin/staffs?limit=2', { headers: cookie });
    expect(all.status).toBe(200);
    const body = (await all.json()) as { data: { email: string }[]; pager: unknown };
    expect(body.data.map((account) => account.email)).toEqual(['new@example.test', 'ope@example.test']);
    expect(body.pager).toEqual({ current_page: 1, last_page: 2, per_page: 2, total: 3 });
    const pending = await app.request('/api/admin/staffs?status=pending', { headers: cookie });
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
          reapply_allowed: false,
        },
      ],
      pager: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    });
  });

  it('Operator・Guest は 403（insufficient_role）、ログインしていなければ 401、誤った値は 400', async () => {
    const { app, login } = setup();
    for (const email of ['ope@example.test', 'new@example.test']) {
      const response = await app.request('/api/admin/staffs', { headers: await login(email) });
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ message: 'insufficient_role' });
    }
    expect((await app.request('/api/admin/staffs')).status).toBe(401);
    const invalid = await app.request('/api/admin/staffs?status=unknown', {
      headers: await login('boss@example.test'),
    });
    expect(invalid.status).toBe(400);
  });

  it('権限を外された Administrator は、ログインしたままでも 403', async () => {
    const { app, admin, administrator, login } = setup();
    const cookie = await login('boss@example.test');
    admin.accounts.byId(administrator.requiredId)!.role = 'operator';
    expect((await app.request('/api/admin/staffs', { headers: cookie })).status).toBe(403);
  });
});

describe('POST /api/admin/staffs/{id}/approvals/store', () => {
  it('承認すると operator・利用中にし、承認者・日時・結果・操作した場所を記録する', async () => {
    const { admin, pending, login, approve } = setup();
    const response = await approve(await login('boss@example.test'), pending.requiredId, 'approved');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: 3, role: 'operator', status: 'active' });
    expect(admin.operations.rows).toEqual([
      expect.objectContaining({
        staffId: 3,
        operation: 'approved',
        operatorStaffId: 1,
        channel: 'admin_site',
        operatedAt: new Date('2026-06-01T00:00:00Z'),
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

describe('Slack の通知への反映', () => {
  it('通知した利用申請を管理サイトで承認・削除すると、通知の書き換えを頼み、通知していなければ頼まない', async () => {
    const { admin, pending, login, approve, send } = setup();
    const other = admin.accounts.add('other@example.test');
    const silent = admin.accounts.add('silent@example.test');
    for (const account of [pending, other]) {
      admin.accounts
        .byId(account.requiredId)!
        .rememberApprovalMessage({ channel: 'C1', messageId: `ts-${account.id}` });
    }
    const cookie = await login('boss@example.test');
    const queued = () =>
      admin.jobQueue.approvalMessages.filter((message) => message.kind === 'approval_message_update');
    await approve(cookie, pending.requiredId, 'approved');
    await send(cookie, 'DELETE', `/admin/staffs/${other.requiredId}/delete`);
    await approve(cookie, silent.requiredId, 'rejected');
    expect(queued()).toEqual([
      { kind: 'approval_message_update', accountId: pending.requiredId },
      { kind: 'approval_message_update', accountId: other.requiredId },
    ]);
    // 決まったあとに削除しても、通知は承認の結果のまま残す
    await send(cookie, 'DELETE', `/admin/staffs/${pending.requiredId}/delete`);
    expect(queued()).toHaveLength(2);
  });
});

describe('PUT /api/admin/staffs/{id}/update', () => {
  it('利用中のアカウントの権限を変え、変える前と後の権限を記録する', async () => {
    const { admin, operator, login, send } = setup();
    const cookie = await login('boss@example.test');
    const response = await send(cookie, 'PUT', `/admin/staffs/${operator.requiredId}/update`, {
      role: 'administrator',
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: 2, role: 'administrator', status: 'active' });
    expect(admin.operations.rows).toEqual([
      expect.objectContaining({
        staffId: 2,
        operation: 'role_changed',
        fromRole: 'operator',
        toRole: 'administrator',
        operatorStaffId: 1,
        channel: 'admin_site',
      }),
    ]);
  });

  it('自分自身は 409（self_operation）、利用中でなければ 409（invalid_status）、Administrator 以外は 403', async () => {
    const { administrator, operator, pending, login, send } = setup();
    const cookie = await login('boss@example.test');
    const self = await send(cookie, 'PUT', `/admin/staffs/${administrator.requiredId}/update`, { role: 'operator' });
    expect(await self.json()).toEqual({ message: 'self_operation' });
    const notActive = await send(cookie, 'PUT', `/admin/staffs/${pending.requiredId}/update`, { role: 'operator' });
    expect(await notActive.json()).toEqual({ message: 'invalid_status' });
    const byOperator = await send(
      await login('ope@example.test'),
      'PUT',
      `/admin/staffs/${operator.requiredId}/update`,
      {
        role: 'administrator',
      },
    );
    expect(byOperator.status).toBe(403);
    expect((await send(cookie, 'PUT', `/admin/staffs/${operator.requiredId}/update`, { role: 'owner' })).status).toBe(
      400,
    );
  });
});

describe('DELETE /api/admin/staffs/{id}/delete', () => {
  it('論理削除し、一覧から除き、ログイン中のままでも使えなくし、ログインも拒む', async () => {
    const { app, admin, operator, login, send } = setup();
    const operatorCookie = await login('ope@example.test');
    const cookie = await login('boss@example.test');
    const response = await send(cookie, 'DELETE', `/admin/staffs/${operator.requiredId}/delete`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: 'SUCCESS' });
    expect(admin.accounts.byId(operator.requiredId)!.deletedAt).toEqual(new Date('2026-06-01T00:00:00Z'));
    expect(admin.operations.rows).toEqual([
      expect.objectContaining({ staffId: 2, operation: 'deleted', operatorStaffId: 1 }),
    ]);
    const list = (await (await app.request('/api/admin/staffs', { headers: cookie })).json()) as {
      data: { id: number }[];
    };
    expect(list.data.map((account) => account.id)).toEqual([3, 1]);
    expect((await app.request('/api/admin/auth/me', { headers: operatorCookie })).status).toBe(401);
    const relogin = await app.request('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginBody('ope@example.test')),
    });
    expect(relogin.status).toBe(403);
    expect(await relogin.json()).toEqual({ message: 'account_not_active' });
    expect((await send(cookie, 'DELETE', `/admin/staffs/${operator.requiredId}/delete`)).status).toBe(404);
  });

  it('削除した利用申請中のアカウントは、承認・拒否できない（404）', async () => {
    const { admin, pending, login, approve, send } = setup();
    const cookie = await login('boss@example.test');
    await send(cookie, 'DELETE', `/admin/staffs/${pending.requiredId}/delete`);
    expect((await approve(cookie, pending.requiredId, 'approved')).status).toBe(404);
    expect(admin.accounts.byId(pending.requiredId)!.status).toBe('pending');
    expect(admin.operations.rows.map((row) => row.operation)).toEqual(['deleted']);
  });

  it('自分自身は 409（self_operation）、Administrator 以外は 403', async () => {
    const { administrator, pending, login, send } = setup();
    const self = await send(
      await login('boss@example.test'),
      'DELETE',
      `/admin/staffs/${administrator.requiredId}/delete`,
    );
    expect(self.status).toBe(409);
    expect(await self.json()).toEqual({ message: 'self_operation' });
    const byOperator = await send(
      await login('ope@example.test'),
      'DELETE',
      `/admin/staffs/${pending.requiredId}/delete`,
    );
    expect(byOperator.status).toBe(403);
  });
});

describe('POST /api/admin/staffs/{id}/reapplication/store', () => {
  it('拒否したアカウントに許可すると、次のログインで利用申請中に戻し、もう一度通知する', async () => {
    const { app, admin, pending, login, approve, send } = setup();
    const cookie = await login('boss@example.test');
    await approve(cookie, pending.requiredId, 'rejected');
    const response = await send(cookie, 'POST', `/admin/staffs/${pending.requiredId}/reapplication/store`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: 'rejected', reapply_allowed: true });
    const again = await send(cookie, 'POST', `/admin/staffs/${pending.requiredId}/reapplication/store`);
    expect(await again.json()).toEqual({ message: 'invalid_status' });

    const relogin = await app.request('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginBody('new@example.test')),
    });
    expect(relogin.status).toBe(200);
    expect(await relogin.json()).toMatchObject({ role: 'guest', status: 'pending' });
    expect(admin.accounts.byId(pending.requiredId)!.reapplyAllowed).toBe(false);
    expect(admin.jobQueue.approvalMessages).toEqual([
      expect.objectContaining({ kind: 'approval_request', accountId: 3 }),
    ]);
    expect(admin.operations.rows.map((row) => row.operation)).toEqual(['rejected', 'reapply_allowed']);
  });

  it('拒否でないアカウントは 409（invalid_status）', async () => {
    const { operator, login, send } = setup();
    const response = await send(
      await login('boss@example.test'),
      'POST',
      `/admin/staffs/${operator.requiredId}/reapplication/store`,
    );
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ message: 'invalid_status' });
  });
});

describe('GET /api/admin/staff-operations', () => {
  it('操作の記録を新しい順に、操作された人・操作した人の名前つきで返し、操作で絞る', async () => {
    const { app, operator, pending, login, approve, send } = setup();
    const cookie = await login('boss@example.test');
    await approve(cookie, pending.requiredId, 'approved');
    await send(cookie, 'DELETE', `/admin/staffs/${operator.requiredId}/delete`);
    const response = await app.request('/api/admin/staff-operations', { headers: cookie });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        {
          id: 2,
          staff: { id: 2, name: null, email: 'ope@example.test' },
          operation: 'deleted',
          from_role: null,
          to_role: null,
          operator_name: '管理 太郎',
          channel: 'admin_site',
          operated_at: '2026-06-01T09:00:00+09:00',
        },
        {
          id: 1,
          staff: { id: 3, name: null, email: 'new@example.test' },
          operation: 'approved',
          from_role: null,
          to_role: null,
          operator_name: '管理 太郎',
          channel: 'admin_site',
          operated_at: '2026-06-01T09:00:00+09:00',
        },
      ],
      pager: { current_page: 1, last_page: 1, per_page: 10, total: 2 },
    });
    const approved = (await (
      await app.request('/api/admin/staff-operations?operation=approved', { headers: cookie })
    ).json()) as {
      data: unknown[];
    };
    expect(approved.data).toHaveLength(1);
    expect(
      (await app.request('/api/admin/staff-operations', { headers: await login('new@example.test') })).status,
    ).toBe(403);
  });
});
