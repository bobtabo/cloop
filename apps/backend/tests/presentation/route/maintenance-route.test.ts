/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { fakeAdminDeps } from '../../helpers/admin-fakes';
import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { MemoryMaintenanceRepository } from '../../helpers/maintenance-fakes';
import { testApp } from '../../helpers/test-helpers';

const WEB_ORIGIN = 'https://web.example.test';
const CSRF = { 'X-Requested-With': 'XMLHttpRequest', Origin: WEB_ORIGIN };

function setup() {
  const clock = { now: new Date('2026-06-01T00:00:00Z') };
  const now = () => clock.now;
  const admin = fakeAdminDeps();
  admin.accounts.add('adm@example.test', 'administrator', 'active');
  admin.accounts.add('ope@example.test', 'operator', 'active');
  const maintenances = new MemoryMaintenanceRepository();
  const { app } = testApp({ auth: fakeAuthDeps(now), admin, maintenances, now });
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
  return { app, clock, maintenances, adminLogin, send };
}

describe('POST /api/admin/maintenances/store', () => {
  it('開始日時を省略するとすぐに開始し、利用者の API は 503 になり、管理サイト・ヘルスチェックは止めない', async () => {
    const { app, adminLogin, send } = setup();
    const cookie = await adminLogin('adm@example.test');
    const response = await send(cookie, 'POST', '/admin/maintenances/store', {
      end_at: '2026-06-01T03:00:00Z',
      message: 'ただいまメンテナンス中です。',
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id: 1,
      status: 'running',
      start_at: '2026-06-01T09:00:00+09:00',
      end_at: '2026-06-01T12:00:00+09:00',
      ended_at: null,
      message: 'ただいまメンテナンス中です。',
      created_by: '管理 太郎',
      created_at: '2026-06-01T09:00:00+09:00',
    });
    const blocked = await app.request('/api/items');
    expect(blocked.status).toBe(503);
    expect(await blocked.json()).toEqual({
      message: 'under_maintenance',
      maintenance: { message: 'ただいまメンテナンス中です。', end_at: '2026-06-01T12:00:00+09:00' },
    });
    expect((await app.request('/api/health')).status).toBe(200);
    expect((await app.request('/api/admin/maintenances', { headers: cookie })).status).toBe(200);
    expect((await app.request('/api/announcements')).status).not.toBe(503);
  });

  it('開始日時を入れると予約し、その時刻になると開始し、終了の予定の日時を過ぎると終わる', async () => {
    const { app, clock, adminLogin, send } = setup();
    const cookie = await adminLogin('adm@example.test');
    const response = await send(cookie, 'POST', '/admin/maintenances/store', {
      start_at: '2026-06-01T01:00:00Z',
      end_at: '2026-06-01T02:00:00Z',
      message: '予定のメンテナンス',
    });
    expect(((await response.json()) as { status: string }).status).toBe('scheduled');
    expect((await app.request('/api/items')).status).not.toBe(503);
    clock.now = new Date('2026-06-01T01:00:00Z');
    expect((await app.request('/api/items')).status).toBe(503);
    clock.now = new Date('2026-06-01T02:00:00Z');
    expect((await app.request('/api/items')).status).not.toBe(503);
    const list = await app.request('/api/admin/maintenances', { headers: cookie });
    expect(await list.json()).toMatchObject({
      running: null,
      data: [{ id: 1, status: 'finished', ended_at: '2026-06-01T11:00:00+09:00' }],
      pager: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    });
  });

  it('期間が重なると 409（maintenance_overlap）、過去の開始日時・開始より前の終了は 400 を返す', async () => {
    const { adminLogin, send } = setup();
    const cookie = await adminLogin('adm@example.test');
    await send(cookie, 'POST', '/admin/maintenances/store', {
      start_at: '2026-06-02T00:00:00Z',
      end_at: '2026-06-02T02:00:00Z',
      message: 'a',
    });
    const overlap = await send(cookie, 'POST', '/admin/maintenances/store', {
      start_at: '2026-06-02T01:00:00Z',
      message: 'b',
    });
    expect(overlap.status).toBe(409);
    expect(await overlap.json()).toEqual({ message: 'maintenance_overlap' });
    const adjacent = await send(cookie, 'POST', '/admin/maintenances/store', {
      start_at: '2026-06-02T02:00:00Z',
      end_at: '2026-06-02T03:00:00Z',
      message: 'c',
    });
    expect(adjacent.status).toBe(200);
    const past = await send(cookie, 'POST', '/admin/maintenances/store', {
      start_at: '2026-05-31T00:00:00Z',
      message: 'd',
    });
    expect(past.status).toBe(400);
    const reversed = await send(cookie, 'POST', '/admin/maintenances/store', {
      start_at: '2026-06-03T02:00:00Z',
      end_at: '2026-06-03T01:00:00Z',
      message: 'e',
    });
    expect(reversed.status).toBe(400);
    expect((await send(cookie, 'POST', '/admin/maintenances/store', { message: '' })).status).toBe(400);
  });

  it('Administrator でないと 403 を返す', async () => {
    const { app, adminLogin, send } = setup();
    const cookie = await adminLogin('ope@example.test');
    expect((await send(cookie, 'POST', '/admin/maintenances/store', { message: 'a' })).status).toBe(403);
    expect((await app.request('/api/admin/maintenances', { headers: cookie })).status).toBe(403);
  });
});

describe('PATCH /api/admin/maintenances/{id}/finish・cancel', () => {
  it('メンテナンス中を解除すると利用者の API を戻し、開始前でないものの取り消しは 409 を返す', async () => {
    const { app, clock, adminLogin, send } = setup();
    const cookie = await adminLogin('adm@example.test');
    await send(cookie, 'POST', '/admin/maintenances/store', { message: 'すぐ' });
    expect((await send(cookie, 'PATCH', '/admin/maintenances/1/cancel')).status).toBe(409);
    clock.now = new Date('2026-06-01T00:30:00Z');
    const finished = await send(cookie, 'PATCH', '/admin/maintenances/1/finish');
    expect(finished.status).toBe(200);
    expect(await finished.json()).toMatchObject({ status: 'finished', ended_at: '2026-06-01T09:30:00+09:00' });
    expect((await app.request('/api/items')).status).not.toBe(503);
    expect((await send(cookie, 'PATCH', '/admin/maintenances/1/finish')).status).toBe(409);
  });

  it('開始前の予約を取り消すと、その時刻になっても開始せず、解除は 409・無い ID は 404 を返す', async () => {
    const { app, clock, adminLogin, send } = setup();
    const cookie = await adminLogin('adm@example.test');
    await send(cookie, 'POST', '/admin/maintenances/store', {
      start_at: '2026-06-01T01:00:00Z',
      end_at: '2026-06-01T02:00:00Z',
      message: '予約',
    });
    expect((await send(cookie, 'PATCH', '/admin/maintenances/1/finish')).status).toBe(409);
    const cancelled = await send(cookie, 'PATCH', '/admin/maintenances/1/cancel');
    expect(await cancelled.json()).toMatchObject({ status: 'cancelled', ended_at: null });
    clock.now = new Date('2026-06-01T01:00:00Z');
    expect((await app.request('/api/items')).status).not.toBe(503);
    expect((await send(cookie, 'PATCH', '/admin/maintenances/9/cancel')).status).toBe(404);
    // 終了の予定の日時を過ぎても、取り消したものは終わった日時を返さない
    clock.now = new Date('2026-06-01T03:00:00Z');
    const list = await app.request('/api/admin/maintenances', { headers: cookie });
    expect(await list.json()).toMatchObject({ data: [{ status: 'cancelled', ended_at: null }] });
  });
});
