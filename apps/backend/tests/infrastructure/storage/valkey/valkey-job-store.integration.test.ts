/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import type { Job } from '../../../../src/domain/job';
import { connectTestValkey } from '../../../integration/integration-helpers';
import { ValkeyCache } from '../../../../src/infrastructure/storage/valkey/valkey-cache';
import { ValkeyJobStore } from '../../../../src/infrastructure/storage/valkey/valkey-job-store';

const client = connectTestValkey();
afterAll(() => client.quit());
beforeEach(async () => {
  await client.flushdb();
});

const job: Job = {
  jobId: '0f8e3c2a-1b2c-4d3e-8f90-123456789abc',
  userId: 1,
  type: 'item_analysis',
  status: 'queued',
  payload: { image_keys: ['uploads/1/a.jpg'] },
  createdAt: '2026-12-26T00:00:00.000Z',
  updatedAt: '2026-12-26T00:00:00.000Z',
};

describe('ValkeyJobStore', () => {
  const store = new ValkeyJobStore(client, () => new Date('2026-12-26T00:01:00.000Z'), 600);

  it('ユーザー ID とジョブ ID のキーに、保持期間付きで保持する', async () => {
    await store.create(job);
    const key = `job:1:${job.jobId}`;
    expect(await client.ttl(key)).toBeGreaterThan(590);
    expect(await store.get(1, job.jobId)).toEqual(job);
    // ほかのユーザーからは見えない
    expect(await store.get(2, job.jobId)).toBeNull();
  });

  const claim = async () => {
    const result = await store.claim(1, job.jobId, 60);
    if (result.state !== 'claimed') throw new Error(`claim できませんでした: ${result.state}`);
    return result.claim;
  };

  it('権利を取って処理中にし、完了にすると権利を返す。保持期間は延ばさない', async () => {
    await store.create(job);
    const key = `job:1:${job.jobId}`;
    await client.expire(key, 100);
    const claimed = await claim();
    expect(claimed.job.status).toBe('processing');
    expect(await client.ttl(`${key}:lock`)).toBeGreaterThan(50);
    expect(await store.finish(claimed, { status: 'completed', result: { detected_items: [] } })).toBe(true);
    expect(await store.get(1, job.jobId)).toMatchObject({
      status: 'completed',
      result: { detected_items: [] },
      updatedAt: '2026-12-26T00:01:00.000Z',
    });
    expect(await client.exists(`${key}:lock`)).toBe(0);
    expect(await client.ttl(key)).toBeLessThanOrEqual(100);
  });

  it('実行中は、ほかのワーカーは権利を取れない。終わったジョブは finished', async () => {
    await store.create(job);
    const claimed = await claim();
    expect(await store.claim(1, job.jobId, 60)).toEqual({ state: 'busy' });
    await store.finish(claimed, { status: 'completed', result: {} });
    expect(await store.claim(1, job.jobId, 60)).toMatchObject({ state: 'finished', job: { status: 'completed' } });
    expect(await store.claim(1, 'missing', 60)).toEqual({ state: 'missing' });
  });

  it('権利を失ったワーカーは、ほかのワーカーの結果を上書きしない（完了 → 失敗にならない）', async () => {
    await store.create(job);
    const stale = await claim();
    // 権利の期限が切れ、ほかのワーカーが取り直して完了にした
    await client.del(`job:1:${job.jobId}:lock`);
    const fresh = await claim();
    expect(await store.finish(fresh, { status: 'completed', result: { detected_items: [] } })).toBe(true);
    expect(await store.finish(stale, { status: 'failed', failure: 'analysis_failed' })).toBe(false);
    expect(await store.get(1, job.jobId)).toMatchObject({ status: 'completed' });
  });

  it('権利を返すと、取り直せる（再試行）', async () => {
    await store.create(job);
    await store.release(await claim());
    expect((await store.claim(1, job.jobId, 60)).state).toBe('claimed');
  });

  it('受付のままなら、失敗にする（SQS に送れなかったとき）', async () => {
    await store.create(job);
    expect(await store.failQueued(job, 'analysis_failed')).toBe(true);
    expect(await store.get(1, job.jobId)).toMatchObject({ status: 'failed', failure: 'analysis_failed' });
    expect(await client.exists(`job:1:${job.jobId}:lock`)).toBe(0);
  });

  it('送れたのに応答だけが失われ、ワーカーが実行中・完了済みなら、失敗にしない', async () => {
    await store.create(job);
    const running = await claim();
    expect(await store.failQueued(job, 'analysis_failed')).toBe(false);
    await store.finish(running, { status: 'completed', result: { detected_items: [] } });
    expect(await store.failQueued(job, 'analysis_failed')).toBe(false);
    expect(await store.get(1, job.jobId)).toMatchObject({ status: 'completed', result: { detected_items: [] } });
  });

  it('保持期間が過ぎたジョブは、失敗にしても作り直さない', async () => {
    await store.create(job);
    await client.del(`job:1:${job.jobId}`);
    expect(await store.failQueued(job, 'analysis_failed')).toBe(false);
    expect(await store.get(1, job.jobId)).toBeNull();
  });

  it('同じジョブ ID では作れない', async () => {
    await store.create(job);
    await expect(store.create(job)).rejects.toThrow();
  });

  it('退会時に、ジョブのキー・権利のキーも消える', async () => {
    await store.create(job);
    await claim();
    expect(await new ValkeyCache(client).deleteUserKeys(1)).toBe(2);
  });
});
