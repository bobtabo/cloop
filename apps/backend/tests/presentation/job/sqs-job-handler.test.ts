/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SQSEvent, SQSRecord } from 'aws-lambda';
import { describe, expect, it, vi } from 'vitest';

import type { JobOutcome } from '../../../src/application/job/job-run';
import { captureLogger } from '../../helpers/test-helpers';
import { getLogContext } from '../../../src/support/logging/log-context';
import {
  createSqsJobHandler,
  parseApprovalMessage,
  parseJobMessage,
} from '../../../src/presentation/job/sqs-job-handler';

const record = (id: string, body: unknown, receiveCount = 1): SQSRecord =>
  ({
    messageId: id,
    receiptHandle: `handle-${id}`,
    body: typeof body === 'string' ? body : JSON.stringify(body),
    attributes: { ApproximateReceiveCount: String(receiveCount) },
  }) as unknown as SQSRecord;
const event = (...records: SQSRecord[]) => ({ Records: records }) as SQSEvent;
const body = { jobId: 'job-1', userId: 1, type: 'item_analysis', requestId: 'req-1' };

describe('parseJobMessage', () => {
  it('形の正しいメッセージだけを読む', () => {
    expect(parseJobMessage(JSON.stringify(body))).toEqual(body);
    expect(parseJobMessage('not json')).toBeNull();
    expect(parseJobMessage(JSON.stringify({ ...body, type: 'unknown' }))).toBeNull();
    expect(parseJobMessage(JSON.stringify({ ...body, userId: '1' }))).toBeNull();
  });
});

const interaction = {
  kind: 'approval_interaction',
  accountId: 3,
  result: 'approved',
  chatUserId: 'U1',
  responseUrl: 'https://hooks.slack.com/actions/1',
  requestId: 'req-2',
};

describe('parseApprovalMessage', () => {
  it('利用申請の通知・承認の操作・通知への反映のメッセージだけを読む', () => {
    const request = { kind: 'approval_request', accountId: 3 };
    expect(parseApprovalMessage(JSON.stringify(request))).toEqual(request);
    expect(parseApprovalMessage(JSON.stringify(interaction))).toEqual(interaction);
    const update = { kind: 'approval_message_update', accountId: 3 };
    expect(parseApprovalMessage(JSON.stringify(update))).toEqual(update);
    expect(parseApprovalMessage(JSON.stringify({ ...request, accountId: 0 }))).toBeNull();
    expect(parseApprovalMessage(JSON.stringify({ ...interaction, result: 'maybe' }))).toBeNull();
    expect(parseApprovalMessage(JSON.stringify(body))).toBeNull();
    expect(parseApprovalMessage('broken')).toBeNull();
  });
});

describe('createSqsJobHandler', () => {
  const setup = (
    outcome: (id: string) => Promise<JobOutcome>,
    approval: () => Promise<void> = () => Promise.resolve(),
  ) => {
    const { logger, lines } = captureLogger();
    const delay = vi.fn(() => Promise.resolve());
    const processJob = vi.fn((dto: { message: { jobId: string } }) => outcome(dto.message.jobId));
    const cleanupAccount = vi.fn((dto: { message: { userId: number } }) => outcome(`cleanup-${dto.message.userId}`));
    const notify = vi.fn(approval);
    const chatApprove = vi.fn(approval);
    const updateMessage = vi.fn(approval);
    return {
      handler: createSqsJobHandler({
        jobRun: { execute: processJob },
        accountCleanup: { execute: cleanupAccount },
        approvalRequestNotify: { execute: notify },
        chatApproval: { execute: chatApprove },
        approvalMessageUpdate: { execute: updateMessage },
        queue: { delay },
        logger,
      }),
      delay,
      processJob,
      cleanupAccount,
      notify,
      chatApprove,
      updateMessage,
      lines,
    };
  };

  it('再試行するメッセージだけを失敗として返し、再試行までの間隔を決める', async () => {
    const { handler, delay } = setup((id) =>
      Promise.resolve(id === 'job-2' ? { action: 'retry', delaySeconds: 20 } : { action: 'done' }),
    );
    const result = await handler(event(record('m1', body), record('m2', { ...body, jobId: 'job-2' }, 2)));
    expect(result).toEqual({ batchItemFailures: [{ itemIdentifier: 'm2' }] });
    expect(delay).toHaveBeenCalledWith('handle-m2', 20);
  });

  it('読めないメッセージは、再試行しても変わらないため捨てる（ログを出す）', async () => {
    const { handler, processJob, lines } = setup(() => Promise.resolve({ action: 'done' }));
    expect(await handler(event(record('m1', 'broken')))).toEqual({ batchItemFailures: [] });
    expect(processJob).not.toHaveBeenCalled();
    expect(lines.find((line) => line.message === 'job_message_invalid')).toMatchObject({ level: 'error' });
  });

  it('処理の途中のエラー（Valkey が使えないなど）は、再配信で再試行する', async () => {
    const { handler } = setup(() => Promise.reject(new Error('valkey down')));
    expect(await handler(event(record('m1', body)))).toEqual({ batchItemFailures: [{ itemIdentifier: 'm1' }] });
  });

  it('ログにリクエスト ID・ユーザー ID・ジョブ ID を付ける', async () => {
    let context: unknown;
    const { handler } = setup(() => {
      context = getLogContext();
      return Promise.resolve({ action: 'done' });
    });
    await handler(event(record('m1', body)));
    expect(context).toEqual({ requestId: 'req-1', userId: 1, jobId: 'job-1' });
  });

  it('退会の後片付けのメッセージは、後片付けに渡す（ジョブとして扱わない）', async () => {
    const { handler, processJob, cleanupAccount, delay } = setup((id) =>
      Promise.resolve(id === 'cleanup-7' ? { action: 'retry', delaySeconds: 30 } : { action: 'done' }),
    );
    const result = await handler(
      event(record('m1', { kind: 'account_cleanup', userId: 7 }), record('m2', { kind: 'account_cleanup', userId: 8 })),
    );
    expect(cleanupAccount).toHaveBeenCalledTimes(2);
    expect(processJob).not.toHaveBeenCalled();
    expect(result).toEqual({ batchItemFailures: [{ itemIdentifier: 'm1' }] });
    expect(delay).toHaveBeenCalledWith('handle-m1', 30);
  });

  it('利用申請の通知・承認の操作は、それぞれの UseCase に渡し、失敗は再配信で再試行する', async () => {
    const ok = setup(() => Promise.resolve({ action: 'done' }));
    const request = record('m1', { kind: 'approval_request', accountId: 3 });
    const update = record('m3', { kind: 'approval_message_update', accountId: 4 });
    expect(await ok.handler(event(request, record('m2', interaction), update))).toEqual({ batchItemFailures: [] });
    expect(ok.notify).toHaveBeenCalledWith(expect.objectContaining({ accountId: 3 }));
    expect(ok.updateMessage).toHaveBeenCalledWith(expect.objectContaining({ accountId: 4 }));
    expect(ok.chatApprove).toHaveBeenCalledWith({
      accountId: 3,
      result: 'approved',
      chatUserId: 'U1',
      responseUrl: 'https://hooks.slack.com/actions/1',
      pressedAt: null,
    });
    expect(ok.processJob).not.toHaveBeenCalled();
    const failed = setup(
      () => Promise.resolve({ action: 'done' }),
      () => Promise.reject(new Error('slack down')),
    );
    expect(await failed.handler(event(request))).toEqual({ batchItemFailures: [{ itemIdentifier: 'm1' }] });
    expect(failed.lines.find((line) => line.message === 'approval_job_failed')).toMatchObject({ level: 'error' });
  });
});
