/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { Announcement } from '../../../src/domain/announcement/entity/announcement';
import { PolicyVersion } from '../../../src/domain/policy/entity/policy-version';
import { fakeAdminDeps } from '../../helpers/admin-fakes';
import { MemoryAnnouncementRepository } from '../../helpers/announcement-fakes';
import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { MemoryPolicyVersionRepository } from '../../helpers/policy-fakes';
import { testApp } from '../../helpers/test-helpers';

const BODY = { type: 'doc' as const, content: [{ type: 'paragraph', content: [{ type: 'text', text: '本文' }] }] };

const at = (iso: string) => new Date(iso);

function setup() {
  // 日本時間の 2026-06-01 09:00
  const clock = { now: at('2026-06-01T00:00:00Z') };
  const now = () => clock.now;
  const announcements = new MemoryAnnouncementRepository();
  const policyVersions = new MemoryPolicyVersionRepository();
  const { app } = testApp({ auth: fakeAuthDeps(now), admin: fakeAdminDeps(), announcements, policyVersions, now });
  const announce = (title: string, start: string | null, end: string | null = null) =>
    announcements.create(
      Announcement.create(
        {
          title,
          body: BODY,
          publishStartAt: start === null ? null : at(start),
          publishEndAt: end === null ? null : at(end),
        },
        1,
        at('2026-05-01T00:00:00Z'),
      ),
    );
  const policy = async (kind: 'terms' | 'privacy', number: number, effectiveOn: string | null) => {
    const created = await policyVersions.create(
      PolicyVersion.draft(kind, number, { summary: `第 ${number} 版`, body: BODY }, 1, at('2026-05-01T00:00:00Z')),
    );
    if (effectiveOn === null) return;
    created.publish(effectiveOn, 1, 0, at('2026-05-01T00:00:00Z'));
    await policyVersions.update(created, 0);
  };
  return { app, clock, announce, policy };
}

describe('GET /api/announcements', () => {
  it('ログインしていなくても、公開中のものだけを公開開始の新しい順に返し、途中のキャッシュに持たせる', async () => {
    const { app, announce } = setup();
    await announce('古い', '2026-05-10T00:00:00Z');
    await announce('新しい', '2026-05-20T00:00:00Z');
    await announce('下書き', null);
    await announce('公開予定', '2026-06-02T00:00:00Z');
    await announce('公開終了', '2026-05-01T00:00:00Z', '2026-05-31T00:00:00Z');

    const response = await app.request('/api/announcements');
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=60');
    expect(await response.json()).toEqual({
      data: [
        { id: 2, title: '新しい', publish_start_at: '2026-05-20T09:00:00+09:00' },
        { id: 1, title: '古い', publish_start_at: '2026-05-10T09:00:00+09:00' },
      ],
      pager: { current_page: 1, last_page: 1, per_page: 10, total: 2 },
    });
  });
});

describe('GET /api/announcements/:id', () => {
  it('公開中なら本文つきで返し、下書き・公開予定・公開終了は 404', async () => {
    const { app, announce } = setup();
    await announce('公開中', '2026-05-10T00:00:00Z');
    await announce('下書き', null);
    await announce('公開予定', '2026-06-02T00:00:00Z');
    await announce('公開終了', '2026-05-01T00:00:00Z', '2026-05-31T00:00:00Z');

    const response = await app.request('/api/announcements/1');
    expect(await response.json()).toEqual({
      id: 1,
      title: '公開中',
      publish_start_at: '2026-05-10T09:00:00+09:00',
      body: BODY,
    });
    for (const id of [2, 3, 4, 99]) {
      const hidden = await app.request(`/api/announcements/${id}`);
      expect(hidden.status).toBe(404);
      expect(hidden.headers.get('Cache-Control')).toBe('no-store');
    }
  });
});

describe('GET /api/policies/:kind', () => {
  it('今日（日本時間）に適用中の版を返し、適用開始日より前の版・下書きは返さない', async () => {
    const { app, clock, policy } = setup();
    await policy('terms', 1, '2026-05-01');
    await policy('terms', 2, '2026-06-02');
    await policy('terms', 3, null);

    const current = await app.request('/api/policies/terms');
    expect(await current.json()).toEqual({ kind: 'terms', number: 1, effective_on: '2026-05-01', body: BODY });

    // 日本時間の 2026-06-02 00:00
    clock.now = at('2026-06-01T15:00:00Z');
    const next = await app.request('/api/policies/terms');
    expect(await next.json()).toMatchObject({ number: 2, effective_on: '2026-06-02' });
  });

  it('適用中の版が無ければ 404、種類が違えば 400', async () => {
    const { app, policy } = setup();
    await policy('privacy', 1, '2026-06-10');
    expect((await app.request('/api/policies/privacy')).status).toBe(404);
    expect((await app.request('/api/policies/unknown')).status).toBe(400);
  });
});
