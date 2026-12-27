/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import type { Job } from '../../../src/domain/job';
import { MemoryImageStorage, MemoryJobStore } from '../../helpers/fakes';
import { testApp } from '../../helpers/test-helpers';

const post = (body: unknown, user = '1') => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Test-User': user },
  body: JSON.stringify(body),
});

describe('POST /api/uploads/store', () => {
  it('枚数分の署名付き URL を、ユーザー ID とランダムな ID のキーで発行する', async () => {
    const imageStorage = new MemoryImageStorage();
    const { app } = testApp({ imageStorage });
    const response = await app.request(
      '/api/uploads/store',
      post({ files: [{ content_type: 'image/jpeg' }, { content_type: 'image/jpeg' }] }, '7'),
    );
    expect(response.status).toBe(200);
    const json = (await response.json()) as { data: { image_key: string; expires_at: string }[] };
    expect(json.data.map((upload) => upload.image_key)).toEqual([
      'uploads/7/00000000-0000-4000-8000-000000000001.jpg',
      'uploads/7/00000000-0000-4000-8000-000000000002.jpg',
    ]);
    expect(json.data[0]).toMatchObject({
      url: 'https://s3.example.test/cloop-images',
      fields: { 'Content-Type': 'image/jpeg' },
      expires_at: '2026-12-26T00:05:00.000Z',
    });
    // 形式とサイズの上限・短い有効期限を条件に含める
    expect(imageStorage.posts[0]).toMatchObject({
      contentType: 'image/jpeg',
      maxBytes: 10 * 1024 * 1024,
      expiresInSeconds: 300,
    });
  });

  it('JPEG 以外の形式・枚数の上限を超えるものは 400', async () => {
    const { app } = testApp();
    const wrongType = await app.request('/api/uploads/store', post({ files: [{ content_type: 'image/heic' }] }));
    expect(wrongType.status).toBe(400);
    expect(await wrongType.json()).toEqual({
      message: 'validation_error',
      errors: [{ field: 'files[0].content_type', code: 'invalid_value' }],
    });
    const tooMany = await app.request(
      '/api/uploads/store',
      post({ files: Array.from({ length: 11 }, () => ({ content_type: 'image/jpeg' })) }),
    );
    expect(await tooMany.json()).toMatchObject({ errors: [{ field: 'files', code: 'too_long' }] });
  });

  it('形式の誤りは 400（OpenAPI の検証）', async () => {
    const { app } = testApp();
    const response = await app.request('/api/uploads/store', post({ files: [] }));
    expect(response.status).toBe(400);
  });

  it('ログインしていなければ 401', async () => {
    const { app } = testApp({ authenticate: undefined });
    const response = await app.request('/api/uploads/store', post({ files: [{ content_type: 'image/jpeg' }] }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ message: 'unauthenticated' });
  });
});

describe('GET /api/jobs/{job_id}', () => {
  const jobId = '0f8e3c2a-1b2c-4d3e-8f90-123456789abc';
  const base: Job = {
    jobId,
    userId: 1,
    type: 'item_analysis',
    status: 'processing',
    payload: {},
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
  };
  const setup = async (job: Job) => {
    const jobStore = new MemoryJobStore();
    await jobStore.create(job);
    return testApp({ jobStore }).app;
  };
  const get = (app: Awaited<ReturnType<typeof setup>>, id = jobId, user = '1') =>
    app.request(`/api/jobs/${id}`, { headers: { 'X-Test-User': user } });

  it('処理中は状態だけを返す', async () => {
    const response = await get(await setup(base));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ job_id: jobId, type: 'item_analysis', status: 'processing' });
  });

  it('完了したら結果、失敗したら理由を返す', async () => {
    const completed = await get(await setup({ ...base, status: 'completed', result: { detectedItems: [] } }));
    expect(await completed.json()).toMatchObject({ status: 'completed', result: { detected_items: [] } });
    const failed = await get(await setup({ ...base, status: 'failed', failure: 'analysis_failed' }));
    expect(await failed.json()).toEqual({
      job_id: jobId,
      type: 'item_analysis',
      status: 'failed',
      message: 'analysis_failed',
    });
  });

  it('ほかのユーザーのジョブ・無いジョブ・形の違う ID は 404', async () => {
    const app = await setup(base);
    expect((await get(app, jobId, '2')).status).toBe(404);
    expect((await get(app, '0f8e3c2a-1b2c-4d3e-8f90-000000000000')).status).toBe(404);
    expect((await get(app, 'not-a-uuid')).status).toBe(404);
  });

  it('ログインしていなければ 401', async () => {
    const jobStore = new MemoryJobStore();
    const { app } = testApp({ jobStore, authenticate: undefined });
    expect((await app.request(`/api/jobs/${jobId}`)).status).toBe(401);
  });
});
