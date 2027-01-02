/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { fakeAdminDeps } from '../../helpers/admin-fakes';
import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { MemoryPolicyVersionRepository } from '../../helpers/policy-fakes';
import { testApp } from '../../helpers/test-helpers';

const WEB_ORIGIN = 'https://web.example.test';
const CSRF = { 'X-Requested-With': 'XMLHttpRequest', Origin: WEB_ORIGIN };

const BODY = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '第 1 条' }] }] };

function setup() {
  // 日本時間の 2026-06-01 09:00
  const clock = { now: new Date('2026-06-01T00:00:00Z') };
  const now = () => clock.now;
  const admin = fakeAdminDeps();
  admin.accounts.add('adm@example.test', 'administrator', 'active');
  admin.accounts.add('ope@example.test', 'operator', 'active');
  const policyVersions = new MemoryPolicyVersionRepository();
  const { app } = testApp({ auth: fakeAuthDeps(now), admin, policyVersions, now });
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
  const send = async (cookie: Record<string, string>, method: string, path: string, body?: unknown) =>
    app.request(`/api${path}`, {
      method,
      headers: { ...cookie, ...CSRF, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { clock, policyVersions, adminLogin, send };
}

describe('利用規約・プライバシーポリシーの版の管理', () => {
  it('Operator が下書きを作って直し、Administrator が公開すると、適用開始日から適用中になる', async () => {
    const { adminLogin, send } = setup();
    const ope = await adminLogin('ope@example.test');
    const adm = await adminLogin('adm@example.test');

    const created = await send(ope, 'POST', '/admin/policies/terms/versions/store', { summary: '初版', body: BODY });
    expect(created.status).toBe(200);
    expect(await created.json()).toEqual({
      number: 1,
      status: 'draft',
      effective_on: null,
      summary: '初版',
      updated_by: expect.any(String),
      updated_at: '2026-06-01T09:00:00+09:00',
      version: 0,
      body: BODY,
    });

    const edited = await send(ope, 'PUT', '/admin/policies/terms/versions/1/update', {
      summary: '初版（直し）',
      body: BODY,
      version: 0,
    });
    expect(await edited.json()).toMatchObject({ summary: '初版（直し）', version: 1, status: 'draft' });

    // Operator は公開できない
    const forbidden = await send(ope, 'POST', '/admin/policies/terms/versions/1/publication/store', {
      effective_on: '2026-06-01',
      version: 1,
    });
    expect(forbidden.status).toBe(403);

    const published = await send(adm, 'POST', '/admin/policies/terms/versions/1/publication/store', {
      effective_on: '2026-06-01',
      version: 1,
    });
    expect(published.status).toBe(200);
    expect(await published.json()).toMatchObject({ number: 1, status: 'published', effective_on: '2026-06-01' });

    // 公開した版は変えられない
    const locked = await send(ope, 'PUT', '/admin/policies/terms/versions/1/update', {
      summary: 'x',
      body: BODY,
      version: 2,
    });
    expect(locked.status).toBe(409);
    expect(await locked.json()).toMatchObject({ message: 'invalid_status' });
  });

  it('次の版を予約すると、適用開始日までは前の版が適用中で、その日から過去の版になる', async () => {
    const { adminLogin, send, clock } = setup();
    const ope = await adminLogin('ope@example.test');
    const adm = await adminLogin('adm@example.test');
    await send(ope, 'POST', '/admin/policies/privacy/versions/store', { summary: '初版', body: BODY });
    await send(adm, 'POST', '/admin/policies/privacy/versions/1/publication/store', {
      effective_on: '2026-06-01',
      version: 0,
    });
    await send(ope, 'POST', '/admin/policies/privacy/versions/store', { summary: '改定', body: BODY });
    await send(adm, 'POST', '/admin/policies/privacy/versions/2/publication/store', {
      effective_on: '2026-06-02',
      version: 0,
    });

    const statuses = async () =>
      (
        (await (await send(ope, 'GET', '/admin/policies/privacy/versions')).json()) as {
          data: { number: number; status: string }[];
        }
      ).data.map((row) => [row.number, row.status]);
    expect(await statuses()).toEqual([
      [2, 'scheduled'],
      [1, 'published'],
    ]);
    // 日本時間の 2026-06-02 00:00
    clock.now = new Date('2026-06-01T15:00:00Z');
    const relogin = await adminLogin('ope@example.test');
    const list = await send(relogin, 'GET', '/admin/policies/privacy/versions');
    expect(((await list.json()) as { data: { status: string }[] }).data.map((row) => row.status)).toEqual([
      'published',
      'archived',
    ]);
  });

  it('下書きは 1 つだけ', async () => {
    const { adminLogin, send } = setup();
    const ope = await adminLogin('ope@example.test');
    await send(ope, 'POST', '/admin/policies/terms/versions/store', { summary: '初版', body: BODY });
    const second = await send(ope, 'POST', '/admin/policies/terms/versions/store', { summary: '二つ目', body: BODY });
    expect(second.status).toBe(409);
    expect(await second.json()).toMatchObject({ message: 'invalid_status' });
    // 種類が違えば作れる
    const privacy = await send(ope, 'POST', '/admin/policies/privacy/versions/store', { summary: '初版', body: BODY });
    expect(await privacy.json()).toMatchObject({ number: 1 });
  });

  it('適用開始日は今日以降で、公開済みの版より前にはできない', async () => {
    const { adminLogin, send } = setup();
    const ope = await adminLogin('ope@example.test');
    const adm = await adminLogin('adm@example.test');
    await send(ope, 'POST', '/admin/policies/terms/versions/store', { summary: '初版', body: BODY });
    const past = await send(adm, 'POST', '/admin/policies/terms/versions/1/publication/store', {
      effective_on: '2026-05-31',
      version: 0,
    });
    expect(past.status).toBe(400);
    expect(await past.json()).toMatchObject({ errors: [{ field: 'effective_on', code: 'out_of_range' }] });
    await send(adm, 'POST', '/admin/policies/terms/versions/1/publication/store', {
      effective_on: '2026-06-10',
      version: 0,
    });
    await send(ope, 'POST', '/admin/policies/terms/versions/store', { summary: '改定', body: BODY });
    const before = await send(adm, 'POST', '/admin/policies/terms/versions/2/publication/store', {
      effective_on: '2026-06-05',
      version: 0,
    });
    expect(before.status).toBe(400);
  });

  it('本文に使えない要素があれば 400、無い版は 404、古いバージョンは 409', async () => {
    const { adminLogin, send } = setup();
    const ope = await adminLogin('ope@example.test');
    const invalid = await send(ope, 'POST', '/admin/policies/terms/versions/store', {
      summary: '初版',
      body: { type: 'doc', content: [{ type: 'paragraph', attrs: { style: 'x' } }] },
    });
    expect(invalid.status).toBe(400);
    expect((await send(ope, 'GET', '/admin/policies/terms/versions/9')).status).toBe(404);
    await send(ope, 'POST', '/admin/policies/terms/versions/store', { summary: '初版', body: BODY });
    await send(ope, 'PUT', '/admin/policies/terms/versions/1/update', { summary: 'a', body: BODY, version: 0 });
    const stale = await send(ope, 'PUT', '/admin/policies/terms/versions/1/update', {
      summary: 'b',
      body: BODY,
      version: 0,
    });
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ message: 'version_conflict' });
    const detail = await send(ope, 'GET', '/admin/policies/terms/versions/1');
    expect(await detail.json()).toMatchObject({ number: 1, summary: 'a', body: BODY });
  });
});
