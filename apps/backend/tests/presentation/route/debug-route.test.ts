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

function setup(adminDebug: boolean) {
  const now = () => new Date('2026-06-01T00:00:00Z');
  const admin = fakeAdminDeps();
  admin.accounts.add('boss@example.test', 'administrator', 'active');
  admin.accounts.add('ope@example.test', 'operator', 'active');
  const { app } = testApp({
    config: { webOrigins: [WEB_ORIGIN], adminDebug },
    authenticate: undefined,
    auth: fakeAuthDeps(now),
    admin,
    now,
  });
  const login = async (email: string) => {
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
  const store = (cookie: Record<string, string>) =>
    app.request('/api/admin/debug/staffs/store', { method: 'POST', headers: { ...cookie, ...CSRF } });
  return { admin, login, store };
}

describe('POST /api/admin/debug/staffs/store', () => {
  it('Administrator が押すたびに、ダミーのアカウントを利用申請中で登録し、利用申請を通知する', async () => {
    const { admin, login, store } = setup(true);
    const cookie = await login('boss@example.test');
    const first = await store(cookie);
    expect(first.status).toBe(200);
    const body = (await first.json()) as { id: number; email: string; name: string; role: string; status: string };
    expect(body).toMatchObject({ role: 'guest', status: 'pending' });
    expect(body.email).toMatch(/^debug-[0-9a-f]{8}@example\.com$/);
    expect(body.name).toMatch(/^デバッグ [0-9a-f]{8}$/);
    expect((await store(cookie)).status).toBe(200);
    expect(admin.jobQueue.approvalMessages).toEqual([
      expect.objectContaining({ kind: 'approval_request', accountId: body.id }),
      expect.objectContaining({ kind: 'approval_request' }),
    ]);
  });

  it('Administrator でなければ 403', async () => {
    const { admin, login, store } = setup(true);
    const response = await store(await login('ope@example.test'));
    expect(response.status).toBe(403);
    expect(admin.jobQueue.approvalMessages).toEqual([]);
  });

  it('設定で有効にしていなければ 404', async () => {
    const { login, store } = setup(false);
    expect((await store(await login('boss@example.test'))).status).toBe(404);
  });
});
