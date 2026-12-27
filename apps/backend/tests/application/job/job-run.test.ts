/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ExternalServiceError } from '../../../src/errors/external-service-error';
import type { Job, JobMessage } from '../../../src/domain/job';
import { MemoryJobStore } from '../../helpers/fakes';
import { captureLogger } from '../../helpers/test-helpers';
import { JobRunDto } from '../../../src/application/job/dto/job-run-dto';
import { type JobHandler, JobRun } from '../../../src/application/job/job-run';

const job: Job = {
  jobId: '00000000-0000-4000-8000-000000000001',
  userId: 1,
  type: 'item_analysis',
  status: 'queued',
  payload: { image_keys: ['uploads/1/a.jpg'] },
  createdAt: '2026-12-26T00:00:00.000Z',
  updatedAt: '2026-12-26T00:00:00.000Z',
};
const message: JobMessage = { jobId: job.jobId, userId: 1, type: 'item_analysis', requestId: 'req-1' };

describe('JobRun', () => {
  let store: MemoryJobStore;
  beforeEach(async () => {
    store = new MemoryJobStore();
    await store.create(job);
  });
  const worker = (handler?: JobHandler) => {
    const { logger, lines } = captureLogger();
    const run = new JobRun(
      { store, handlers: handler ? { item_analysis: handler } : {}, logger },
      { maxReceiveCount: 3, retryDelaySeconds: (count) => count * 10 },
    );
    const process = (m: JobMessage, receiveCount: number) => run.execute(new JobRunDto(m, receiveCount));
    return { process, lines };
  };

  it('成功したら、結果を持って完了にする', async () => {
    const handler = vi.fn((running: Job) => {
      expect(running.status).toBe('processing');
      return Promise.resolve({ detected_items: [] });
    });
    const { process } = worker(handler);
    expect(await process(message, 1)).toEqual({ action: 'done' });
    expect(await store.get(1, job.jobId)).toMatchObject({ status: 'completed', result: { detected_items: [] } });
  });

  it('終わったジョブは、もう一度届いても実行しない（SQS の重複配信）', async () => {
    store.jobs.set(`1:${job.jobId}`, { ...job, status: 'completed', result: { detected_items: [] } });
    const handler = vi.fn();
    expect(await worker(handler).process(message, 2)).toEqual({ action: 'done' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('保持期間の過ぎたジョブは実行しない', async () => {
    const handler = vi.fn();
    const { process, lines } = worker(handler);
    expect(await process({ ...message, jobId: 'missing' }, 1)).toEqual({ action: 'done' });
    expect(handler).not.toHaveBeenCalled();
    expect(lines.some((line) => line.message === 'job_not_found')).toBe(true);
  });

  it('同じジョブの重複配信が重なったら、後のほうは実行しない（先の結果を上書きしない）', async () => {
    let finishFirst: (value: unknown) => void = () => undefined;
    const handler = vi.fn(
      () =>
        new Promise((resolve) => {
          finishFirst = resolve;
        }),
    );
    const { process } = worker(handler);
    const first = process(message, 1);
    await vi.waitFor(() => expect(handler).toHaveBeenCalledTimes(1));
    // 消さずに、権利の期限の後にもう一度確かめる
    expect(await process(message, 1)).toEqual({ action: 'retry', delaySeconds: 300 });
    finishFirst({ detected_items: [] });
    expect(await first).toEqual({ action: 'done' });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(await store.get(1, job.jobId)).toMatchObject({ status: 'completed' });
    // 期限の後の配信では、終わっているので消す
    expect(await process(message, 2)).toEqual({ action: 'done' });
  });

  it('落ちたワーカーの権利が残っていたら、期限の後に取り直して実行する（メッセージを捨てない）', async () => {
    const handler = vi.fn(() => Promise.resolve({ detected_items: [] }));
    const { process } = worker(handler);
    store.locks.set(`1:${job.jobId}`, 'abandoned');
    expect(await process(message, 1)).toEqual({ action: 'retry', delaySeconds: 300 });
    store.locks.delete(`1:${job.jobId}`); // 権利の期限が切れた
    expect(await process(message, 2)).toEqual({ action: 'done' });
    expect(await store.get(1, job.jobId)).toMatchObject({ status: 'completed' });
  });

  it('権利を失っていたら（期限切れでほかが取り直した）、結果を書かない', async () => {
    const { process, lines } = worker(() => {
      // 実行中に権利の期限が切れ、ほかのワーカーが取り直した
      store.locks.set(`1:${job.jobId}`, 'other');
      return Promise.resolve({ detected_items: [] });
    });
    expect(await process(message, 1)).toEqual({ action: 'done' });
    expect((await store.get(1, job.jobId))?.status).toBe('processing');
    expect(lines.some((line) => line.message === 'job_lease_lost')).toBe(true);
  });

  it('一時的な失敗は、回数の上限まで間を空けて再試行する', async () => {
    const { process } = worker(() => Promise.reject(new ExternalServiceError('gemini')));
    expect(await process(message, 1)).toEqual({ action: 'retry', delaySeconds: 10 });
    expect(await process(message, 2)).toEqual({ action: 'retry', delaySeconds: 20 });
    expect((await store.get(1, job.jobId))?.status).toBe('processing');
    // 次の配信で取り直せるよう、権利を返す
    expect(store.locks.size).toBe(0);
  });

  it('上限に達したら、失敗にしてデッドレターキューに移す', async () => {
    const { process, lines } = worker(() => Promise.reject(new ExternalServiceError('gemini')));
    expect(await process(message, 3)).toEqual({ action: 'retry', delaySeconds: 0 });
    expect(await store.get(1, job.jobId)).toMatchObject({ status: 'failed', failure: 'analysis_failed' });
    expect(lines.find((line) => line.message === 'job_failed')).toMatchObject({ level: 'error', dead_letter: true });
  });

  it('一時的でない失敗は、再試行せずに失敗にする', async () => {
    const { process } = worker(() => Promise.reject(new Error('壊れた画像')));
    expect(await process(message, 1)).toEqual({ action: 'done' });
    expect(await store.get(1, job.jobId)).toMatchObject({ status: 'failed', failure: 'analysis_failed' });
  });

  it('処理の無い種類は、失敗にする', async () => {
    expect(await worker().process(message, 1)).toEqual({ action: 'done' });
    expect((await store.get(1, job.jobId))?.status).toBe('failed');
  });
});
