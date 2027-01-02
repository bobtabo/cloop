/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { fakeAdminDeps } from '../../helpers/admin-fakes';
import { MemoryAnnouncementRepository, MemoryAnnouncementRevisionRepository } from '../../helpers/announcement-fakes';
import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { testApp } from '../../helpers/test-helpers';

const WEB_ORIGIN = 'https://web.example.test';
const CSRF = { 'X-Requested-With': 'XMLHttpRequest', Origin: WEB_ORIGIN };

const BODY = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '本文です' }] }] };

function setup() {
  const clock = { now: new Date('2026-06-01T00:00:00Z') };
  const now = () => clock.now;
  const admin = fakeAdminDeps();
  admin.accounts.add('adm@example.test', 'administrator', 'active');
  admin.accounts.add('ope@example.test', 'operator', 'active');
  admin.accounts.add('guest@example.test', 'guest', 'active');
  const announcements = new MemoryAnnouncementRepository();
  const announcementRevisions = new MemoryAnnouncementRevisionRepository();
  const { app } = testApp({ auth: fakeAuthDeps(now), admin, announcements, announcementRevisions, now });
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
  return { app, clock, announcements, announcementRevisions, adminLogin, send };
}

describe('POST /api/admin/announcements/store', () => {
  it('公開開始日時を省略して公開すると、すぐに公開し、第 1 版を残す', async () => {
    const { adminLogin, send, announcementRevisions } = setup();
    const cookie = await adminLogin('ope@example.test');
    const response = await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: BODY,
      publish: true,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id: 1,
      title: 'お知らせ',
      status: 'published',
      publish_start_at: '2026-06-01T09:00:00+09:00',
      publish_end_at: null,
      revision: 1,
      updated_by: expect.any(String),
      updated_at: '2026-06-01T09:00:00+09:00',
      version: 0,
      body: BODY,
    });
    expect(announcementRevisions.rows.map((row) => row.revision)).toEqual([1]);
  });

  it('下書きは公開期間を持たない', async () => {
    const { adminLogin, send } = setup();
    const cookie = await adminLogin('ope@example.test');
    const response = await send(cookie, 'POST', '/admin/announcements/store', {
      title: '下書き',
      body: BODY,
      publish: false,
      publish_start_at: '2026-06-02T00:00:00Z',
    });
    expect(await response.json()).toMatchObject({ status: 'draft', publish_start_at: null, publish_end_at: null });
  });

  it('本文に使えない要素があれば 400', async () => {
    const { adminLogin, send } = setup();
    const cookie = await adminLogin('ope@example.test');
    const response = await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: { type: 'doc', content: [{ type: 'codeBlock', content: [{ type: 'text', text: 'x' }] }] },
      publish: true,
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      message: 'validation_error',
      errors: [{ field: 'body.content[0]', code: 'invalid_value' }],
    });
  });

  it('過去の公開開始日時・公開開始より前の公開終了日時は 400', async () => {
    const { adminLogin, send } = setup();
    const cookie = await adminLogin('ope@example.test');
    const response = await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: BODY,
      publish: true,
      publish_start_at: '2026-05-31T00:00:00Z',
      publish_end_at: '2026-05-30T00:00:00Z',
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      errors: [
        { field: 'publish_start_at', code: 'out_of_range' },
        { field: 'publish_end_at', code: 'out_of_range' },
      ],
    });
  });

  it('Guest は 403', async () => {
    const { adminLogin, send } = setup();
    const cookie = await adminLogin('guest@example.test');
    const response = await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: BODY,
      publish: true,
    });
    expect(response.status).toBe(403);
  });
});

describe('GET /api/admin/announcements', () => {
  it('更新の新しい順に返し、状態で絞れる。件数は状態ごとに返す', async () => {
    const { adminLogin, send, clock } = setup();
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', { title: '下書き', body: BODY, publish: false });
    clock.now = new Date('2026-06-01T01:00:00Z');
    await send(cookie, 'POST', '/admin/announcements/store', {
      title: '予定',
      body: BODY,
      publish: true,
      publish_start_at: '2026-06-10T00:00:00Z',
    });
    clock.now = new Date('2026-06-01T02:00:00Z');
    await send(cookie, 'POST', '/admin/announcements/store', {
      title: '公開中',
      body: BODY,
      publish: true,
      publish_end_at: '2026-06-01T03:00:00Z',
    });
    clock.now = new Date('2026-06-01T04:00:00Z');

    const all = await send(cookie, 'GET', '/admin/announcements');
    const json = (await all.json()) as { data: { title: string; status: string }[]; counts: unknown; pager: unknown };
    expect(json.data.map((row) => [row.title, row.status])).toEqual([
      ['公開中', 'ended'],
      ['予定', 'scheduled'],
      ['下書き', 'draft'],
    ]);
    expect(json.counts).toEqual({ all: 3, draft: 1, scheduled: 1, published: 0, ended: 1 });
    expect(json.pager).toEqual({ current_page: 1, last_page: 1, per_page: 10, total: 3 });
    expect(json.data[0]).not.toHaveProperty('body');

    const drafts = await send(cookie, 'GET', '/admin/announcements?status=draft');
    expect(((await drafts.json()) as { data: { title: string }[] }).data.map((row) => row.title)).toEqual(['下書き']);
  });
});

describe('PUT /api/admin/announcements/:id/update', () => {
  it('更新すると版を上げ、改定履歴に残す。古いバージョンは 409', async () => {
    const { adminLogin, send, clock } = setup();
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', { title: '第 1 版', body: BODY, publish: true });
    clock.now = new Date('2026-06-01T01:00:00Z');
    const updated = await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: '第 2 版',
      body: BODY,
      publish: true,
      version: 0,
    });
    expect(updated.status).toBe(200);
    // 公開開始日時を省略したら、前の公開開始日時のまま
    expect(await updated.json()).toMatchObject({
      title: '第 2 版',
      revision: 2,
      version: 1,
      publish_start_at: '2026-06-01T09:00:00+09:00',
    });

    const stale = await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: '第 3 版',
      body: BODY,
      publish: true,
      version: 0,
    });
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ message: 'version_conflict' });

    const revisions = await send(cookie, 'GET', '/admin/announcements/1/revisions');
    expect(await revisions.json()).toEqual({
      data: [
        { revision: 2, title: '第 2 版', updated_by: expect.any(String), updated_at: '2026-06-01T10:00:00+09:00' },
        { revision: 1, title: '第 1 版', updated_by: expect.any(String), updated_at: '2026-06-01T09:00:00+09:00' },
      ],
    });
  });

  it('公開しないで更新すると下書きに戻す', async () => {
    const { adminLogin, send } = setup();
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', { title: 'お知らせ', body: BODY, publish: true });
    const response = await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: 'お知らせ',
      body: BODY,
      publish: false,
      version: 0,
    });
    expect(await response.json()).toMatchObject({ status: 'draft', publish_start_at: null });
  });

  it('無いお知らせは 404', async () => {
    const { adminLogin, send } = setup();
    const cookie = await adminLogin('ope@example.test');
    const response = await send(cookie, 'PUT', '/admin/announcements/9/update', {
      title: 'お知らせ',
      body: BODY,
      publish: true,
      version: 0,
    });
    expect(response.status).toBe(404);
    expect((await send(cookie, 'GET', '/admin/announcements/9')).status).toBe(404);
    expect((await send(cookie, 'GET', '/admin/announcements/9/revisions')).status).toBe(404);
  });
});

describe('GET /api/admin/announcements/:id', () => {
  it('最新の版を本文つきで返す', async () => {
    const { adminLogin, send } = setup();
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', { title: 'お知らせ', body: BODY, publish: false });
    const response = await send(cookie, 'GET', '/admin/announcements/1');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: 1, title: 'お知らせ', status: 'draft', body: BODY });
  });
});
