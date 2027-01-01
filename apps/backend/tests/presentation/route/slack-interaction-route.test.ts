/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { fakeAdminDeps } from '../../helpers/admin-fakes';
import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { testApp } from '../../helpers/test-helpers';

const RESPONSE_URL = 'https://hooks.slack.com/actions/T1/1/abc';

const payload = (overrides: Record<string, unknown> = {}) => ({
  type: 'block_actions',
  user: { id: 'U1' },
  response_url: RESPONSE_URL,
  actions: [{ action_id: 'staff_approve', value: '3' }],
  ...overrides,
});

const form = (value: unknown) => new URLSearchParams({ payload: JSON.stringify(value) }).toString();

function setup(chatVerifier: 'fake' | 'none' = 'fake') {
  const now = () => new Date('2026-06-01T00:00:00Z');
  const admin = fakeAdminDeps();
  const { app } = testApp({
    authenticate: undefined,
    auth: fakeAuthDeps(now),
    admin: chatVerifier === 'none' ? { ...admin, chatVerifier: null } : admin,
    now,
  });
  const send = (body: string, signature = 'valid') =>
    app.request('/api/admin/slack/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-Slack-Request-Timestamp': '1780272000',
        'X-Slack-Signature': signature,
      },
      body,
    });
  return { admin, send };
}

describe('POST /api/admin/slack/interactions', () => {
  it('署名を確かめた承認・拒否の操作を、ワーカーに渡して 200 を返す', async () => {
    const { admin, send } = setup();
    const approve = await send(form(payload()));
    expect(approve.status).toBe(200);
    expect(await approve.text()).toBe('');
    await send(form(payload({ actions: [{ action_id: 'staff_reject', value: '3' }] })));
    expect(admin.jobQueue.approvalMessages).toEqual([
      expect.objectContaining({
        kind: 'approval_interaction',
        accountId: 3,
        result: 'approved',
        chatUserId: 'U1',
        responseUrl: RESPONSE_URL,
        pressedAt: expect.any(Number) as number,
      }),
      expect.objectContaining({ kind: 'approval_interaction', result: 'rejected' }),
    ]);
  });

  it('名前を変える前の通知のボタン（management_account_reject）も受け付ける', async () => {
    const { admin, send } = setup();
    const approve = await send(form(payload()));
    expect(approve.status).toBe(200);
    expect(await approve.text()).toBe('');
    await send(form(payload({ actions: [{ action_id: 'management_account_reject', value: '3' }] })));
    expect(admin.jobQueue.approvalMessages).toEqual([
      expect.objectContaining({
        kind: 'approval_interaction',
        accountId: 3,
        result: 'approved',
        chatUserId: 'U1',
        responseUrl: RESPONSE_URL,
      }),
      expect.objectContaining({ kind: 'approval_interaction', result: 'rejected' }),
    ]);
  });

  it('署名が合わない・Slack App の設定が無ければ 401', async () => {
    const invalid = setup();
    expect((await invalid.send(form(payload()), 'v0=wrong')).status).toBe(401);
    expect(invalid.admin.jobQueue.approvalMessages).toEqual([]);
    const unconfigured = setup('none');
    expect((await unconfigured.send(form(payload()))).status).toBe(401);
  });

  it('承認・拒否のボタン以外の操作・読めない内容・Slack 以外の返信の URL は、何もせず 200', async () => {
    const { admin, send } = setup();
    for (const body of [
      form(payload({ type: 'view_submission' })),
      form(payload({ actions: [{ action_id: 'other', value: '3' }] })),
      form(payload({ actions: [{ action_id: 'staff_approve', value: 'x' }] })),
      form(payload({ response_url: 'https://evil.example.test/hook' })),
      'payload=not-json',
      '',
    ]) {
      expect((await send(body)).status).toBe(200);
    }
    expect(admin.jobQueue.approvalMessages).toEqual([]);
  });
});
