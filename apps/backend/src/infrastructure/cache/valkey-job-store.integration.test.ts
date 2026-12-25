import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import type { Job } from '../../domain/job';
import { connectTestValkey } from '../../test/integration/helpers';
import { ValkeyCache } from './valkey';
import { ValkeyJobStore } from './valkey-job-store';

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

  it('状態を変えても保持期間は延ばさない', async () => {
    await store.create(job);
    const key = `job:1:${job.jobId}`;
    await client.expire(key, 100);
    const processing = await store.markProcessing(job);
    const completed = await store.complete(processing, { detected_items: [] });
    expect(completed).toMatchObject({ status: 'completed', updatedAt: '2026-12-26T00:01:00.000Z' });
    expect(await store.get(1, job.jobId)).toEqual(completed);
    expect(await client.ttl(key)).toBeLessThanOrEqual(100);
  });

  it('保持期間が過ぎたジョブは、更新しても作り直さない', async () => {
    await store.create(job);
    await client.del(`job:1:${job.jobId}`);
    await store.fail(job, 'analysis_failed');
    expect(await store.get(1, job.jobId)).toBeNull();
  });

  it('同じジョブ ID では作れない', async () => {
    await store.create(job);
    await expect(store.create(job)).rejects.toThrow();
  });

  it('退会時に、ジョブのキーも消える', async () => {
    await store.create(job);
    expect(await new ValkeyCache(client).deleteUserKeys(1)).toBe(1);
  });
});
