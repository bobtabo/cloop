/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { ApprovalRequestVo } from '../../../../src/domain/notification/valueobject/approval-request-vo';
import { ExternalServiceError } from '../../../../src/errors/external-service-error';
import type { ExternalFetch } from '../../../../src/infrastructure/gateway/common/external-fetch';
import { SlackChatNotifier } from '../../../../src/infrastructure/gateway/slack/slack-chat-notifier';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

function setup(response: () => Response) {
  const fetch = vi.fn<ExternalFetch>(() => Promise.resolve(response()));
  return { fetch, notifier: new SlackChatNotifier(fetch, { botToken: 'xoxb-1', approvalChannelId: 'C1' }) };
}

const body = (fetch: ReturnType<typeof setup>['fetch'], index = 0) =>
  JSON.parse(fetch.mock.calls[index]![1].body as string) as Record<string, unknown>;

describe('SlackChatNotifier', () => {
  it('利用申請を、承認・拒否のボタン付きでチャンネルに送る（名前の特別な文字は文字として出す）', async () => {
    const { fetch, notifier } = setup(() => json(200, { ok: true }));
    await notifier.postApprovalRequest(
      new ApprovalRequestVo({
        accountId: 3,
        name: '<b>太郎</b>',
        email: 'new@example.test',
        requestedAt: new Date('2026-06-01T00:00:00Z'),
      }),
    );
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe('https://slack.com/api/chat.postMessage');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer xoxb-1' });
    const message = body(fetch);
    expect(message).toMatchObject({
      channel: 'C1',
      text: '管理サイトの利用申請：&lt;b&gt;太郎&lt;/b&gt;（new@example.test）',
    });
    expect(JSON.stringify(message.blocks)).toContain('"action_id":"staff_approve"');
    expect(JSON.stringify(message.blocks)).toContain('"action_id":"staff_reject"');
    expect(JSON.stringify(message.blocks)).toContain('"value":"3"');
  });

  it('送ったメッセージのチャンネルと ID を返し、決まった内容への書き換えではボタンを消す', async () => {
    const posted = setup(() => json(200, { ok: true, channel: 'C1', ts: '1700000000.000100' }));
    const request = new ApprovalRequestVo({
      accountId: 3,
      name: null,
      email: 'new@example.test',
      requestedAt: new Date(),
    });
    expect(await posted.notifier.postApprovalRequest(request)).toEqual({
      channel: 'C1',
      messageId: '1700000000.000100',
    });
    const updated = setup(() => json(200, { ok: true }));
    await updated.notifier.updateApprovalMessage(
      { channel: 'C1', messageId: '1700000000.000100' },
      { kind: 'deleted', accountName: '新人', operatorName: '<上司>', deletedAt: new Date('2026-06-01T00:00:00Z') },
    );
    expect(updated.fetch.mock.calls[0]![0]).toBe('https://slack.com/api/chat.update');
    const message = body(updated.fetch);
    expect(message).toMatchObject({
      channel: 'C1',
      ts: '1700000000.000100',
      text: '新人 さんのアカウントを、&lt;上司&gt; さんが削除しました',
    });
    expect(JSON.stringify(message.blocks)).not.toContain('"type":"actions"');
    // 通知が消されていても、失敗にしない
    const missing = setup(() => json(200, { ok: false, error: 'message_not_found' }));
    await expect(
      missing.notifier.updateApprovalMessage(
        { channel: 'C1', messageId: '1' },
        {
          kind: 'decided',
          result: 'rejected',
          accountName: '新人',
          approverName: '上司',
          decidedAt: new Date(),
        },
      ),
    ).resolves.toBeUndefined();
  });

  it('Slack がエラーを返したら ExternalServiceError、429 は rate_limited', async () => {
    const failed = setup(() => json(200, { ok: false, error: 'channel_not_found' }));
    const request = new ApprovalRequestVo({
      accountId: 3,
      name: null,
      email: 'new@example.test',
      requestedAt: new Date(),
    });
    await expect(failed.notifier.postApprovalRequest(request)).rejects.toBeInstanceOf(ExternalServiceError);
    const limited = setup(() => json(429, {}));
    await expect(limited.notifier.postApprovalRequest(request)).rejects.toMatchObject({ kind: 'rate_limited' });
  });

  it('利用者のメールアドレスを返し、利用者がいなければ null', async () => {
    const found = setup(() => json(200, { ok: true, user: { profile: { email: 'boss@example.test' } } }));
    await expect(found.notifier.findUserEmail('U1')).resolves.toBe('boss@example.test');
    expect(found.fetch.mock.calls[0]![0]).toBe('https://slack.com/api/users.info?user=U1');
    const missing = setup(() => json(200, { ok: false, error: 'user_not_found' }));
    await expect(missing.notifier.findUserEmail('U9')).resolves.toBeNull();
  });

  it('結果はメッセージを書き換え、承認・拒否できなかったときは押した人にだけ知らせる', async () => {
    const { fetch, notifier } = setup(() => new Response('ok', { status: 200 }));
    const url = 'https://hooks.slack.com/actions/1';
    await notifier.reply(url, {
      kind: 'decided',
      result: 'approved',
      accountName: '太郎',
      approverName: '花子',
      decidedAt: new Date('2026-06-01T00:00:00Z'),
    });
    await notifier.reply(url, { kind: 'insufficient_role' });
    expect(fetch.mock.calls[0]![0]).toBe(url);
    expect(body(fetch, 0)).toMatchObject({
      replace_original: true,
      text: '太郎 さんの利用申請を、花子 さんが承認しました',
    });
    expect(body(fetch, 1)).toMatchObject({ response_type: 'ephemeral', replace_original: false });
  });

  it('Slack 以外の返信の URL には送らない', async () => {
    const { fetch, notifier } = setup(() => new Response('ok'));
    await expect(notifier.reply('https://evil.example.test/', { kind: 'not_found' })).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
