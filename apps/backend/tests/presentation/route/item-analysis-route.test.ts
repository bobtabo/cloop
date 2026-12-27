/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import type { Job } from '../../../src/domain/job';
import { MemoryJobQueue, MemoryJobStore } from '../../helpers/fakes';
import { testApp } from '../../helpers/test-helpers';

const KEY = 'uploads/1/0f8e3c2a-1b2c-4d3e-8f90-00000000000a.jpg';

const post = (body: unknown, user = '1') => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Test-User': user },
  body: JSON.stringify(body),
});

describe('POST /api/item-analyses/store', () => {
  it('画像解析のジョブを登録して 202 を返す', async () => {
    const jobStore = new MemoryJobStore();
    const jobQueue = new MemoryJobQueue();
    const { app } = testApp({ jobStore, jobQueue });
    const response = await app.request('/api/item-analyses/store', post({ image_keys: [KEY] }));
    expect(response.status).toBe(202);
    const json = (await response.json()) as { job_id: string; status: string };
    expect(json).toEqual({ job_id: '00000000-0000-4000-8000-000000000001', status: 'queued' });
    expect(jobQueue.messages).toEqual([
      { jobId: json.job_id, userId: 1, type: 'item_analysis', requestId: 'req-test' },
    ]);
    expect(await jobStore.get(1, json.job_id)).toMatchObject({ payload: { imageKeys: [KEY] } });
  });

  it('ほかのユーザーの画像は 400（image_not_found）、枚数・重複は形式の検証の 400', async () => {
    const { app } = testApp();
    const foreign = await app.request('/api/item-analyses/store', post({ image_keys: [KEY] }, '2'));
    expect(foreign.status).toBe(400);
    expect(await foreign.json()).toEqual({ message: 'image_not_found' });

    const tooMany = await app.request(
      '/api/item-analyses/store',
      post({ image_keys: Array.from({ length: 11 }, (_, i) => KEY.replace('00a', String(i).padStart(3, '0'))) }),
    );
    expect(await tooMany.json()).toMatchObject({ message: 'validation_error', errors: [{ field: 'image_keys' }] });
    const duplicated = await app.request('/api/item-analyses/store', post({ image_keys: [KEY, KEY] }));
    expect(duplicated.status).toBe(400);
  });

  it('ユーザーごとに 1 時間あたり 20 回まで（超えたら 429）', async () => {
    const { app } = testApp();
    for (let i = 0; i < 20; i += 1) {
      expect((await app.request('/api/item-analyses/store', post({ image_keys: [KEY] }))).status).toBe(202);
    }
    const limited = await app.request('/api/item-analyses/store', post({ image_keys: [KEY] }));
    expect(limited.status).toBe(429);
    expect(limited.headers.get('Retry-After')).toBe('3600');
  });

  it('ログインしていなければ 401', async () => {
    const { app } = testApp({ authenticate: undefined });
    expect((await app.request('/api/item-analyses/store', post({ image_keys: [KEY] }))).status).toBe(401);
  });
});

describe('GET /api/jobs/{job_id}（画像解析の結果）', () => {
  it('切り出した画像のキーに、表示用の署名付き URL を問い合わせのたびに付ける', async () => {
    const jobStore = new MemoryJobStore();
    const job: Job = {
      jobId: '0f8e3c2a-1b2c-4d3e-8f90-123456789abc',
      userId: 1,
      type: 'item_analysis',
      status: 'completed',
      payload: { imageKeys: [KEY] },
      result: {
        detectedItems: [
          {
            name: 'デニムパンツ',
            category: 'bottoms',
            color: 'blue',
            pattern: null,
            material: 'デニム',
            thickness: null,
            size: null,
            brand: null,
            imageKeys: ['uploads/1/crop-1.jpg', 'uploads/1/crop-2.jpg'],
          },
        ],
      },
      createdAt: '2026-12-26T00:00:00.000Z',
      updatedAt: '2026-12-26T00:00:00.000Z',
    };
    await jobStore.create(job);
    const { app } = testApp({ jobStore });
    const response = await app.request(`/api/jobs/${job.jobId}`, { headers: { 'X-Test-User': '1' } });
    expect(await response.json()).toEqual({
      job_id: job.jobId,
      type: 'item_analysis',
      status: 'completed',
      result: {
        detected_items: [
          {
            name: 'デニムパンツ',
            category: 'bottoms',
            color: 'blue',
            pattern: null,
            material: 'デニム',
            thickness: null,
            size: null,
            brand: null,
            image_keys: ['uploads/1/crop-1.jpg', 'uploads/1/crop-2.jpg'],
            image_urls: [
              'https://images.example.test/uploads/1/crop-1.jpg?expires=3600',
              'https://images.example.test/uploads/1/crop-2.jpg?expires=3600',
            ],
          },
        ],
      },
    });
  });
});
