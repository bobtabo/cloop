/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { BusinessRuleError } from '../../src/errors/business-rule-error';
import { ExternalServiceError } from '../../src/errors/external-service-error';
import { JpegSanitizer } from '../../src/infrastructure/image/jpeg-sanitizer';
import { MemoryImageStorage, MemoryJobQueue, MemoryJobStore } from '../helpers/fakes';
import { captureLogger, sequentialIds } from '../helpers/test-helpers';
import { ImageService } from '../../src/application/image/image-service';
import { JobService, type JobServiceDeps } from '../../src/application/job/job-service';

const enqueueJob = (deps: Omit<JobServiceDeps, 'imageUrlSigner'>, input: Parameters<JobService['enqueue']>[0]) =>
  new JobService({ ...deps, imageUrlSigner: { sign: (key) => Promise.resolve(key) } }).enqueue(input);

/** 最小の JPEG（コメント付き）。 */
const segment = (marker: number, payload: number[]) => [0xff, marker, 0, payload.length + 2, ...payload];
const withComment = Uint8Array.from([
  0xff,
  0xd8,
  ...segment(0xfe, [0x41, 0x42]),
  ...segment(0xdb, [0, 1, 2]),
  ...segment(0xc0, [8, 0, 1, 0, 1, 1, 1, 0x11, 0]),
  ...segment(0xda, [1, 1, 0, 0, 63, 0]),
  0x12,
  0x34,
  0xff,
  0xd9,
]);
const cleaned = new JpegSanitizer().sanitize(withComment);

const key = 'uploads/1/0f8e3c2a-1b2c-4d3e-8f90-123456789abc.jpg';

describe('一時領域の画像', () => {
  const setup = async () => {
    const storage = new MemoryImageStorage();
    await storage.write(key, withComment, 'image/jpeg');
    return { storage, sanitizer: new JpegSanitizer(), createId: sequentialIds() };
  };

  it('EXIF などを除いてから読む', async () => {
    expect([...(await new ImageService(await setup()).loadUploaded(1, key))]).toEqual([...cleaned]);
  });

  it('ほかのユーザーのキー・形の違うキー・無い画像・JPEG でない画像は image_not_found', async () => {
    const deps = await setup();
    await deps.storage.write(
      'uploads/1/00000000-0000-4000-8000-000000000099.jpg',
      Uint8Array.of(1, 2, 3),
      'image/jpeg',
    );
    for (const [userId, imageKey] of [
      [2, key],
      [1, 'uploads/1/../2/x.jpg'],
      [1, 'items/1/0f8e3c2a-1b2c-4d3e-8f90-123456789abc.jpg'],
      [1, 'uploads/1/0f8e3c2a-1b2c-4d3e-8f90-000000000000.jpg'],
      [1, 'uploads/1/00000000-0000-4000-8000-000000000099.jpg'],
    ] as const) {
      const error = await new ImageService(deps).loadUploaded(userId, imageKey).catch((caught: unknown) => caught);
      expect(error, imageKey).toBeInstanceOf(BusinessRuleError);
      expect((error as BusinessRuleError).code).toBe('image_not_found');
    }
  });

  it('登録の確定で、EXIF などを除いた画像を保存領域に保存する', async () => {
    const deps = await setup();
    const itemKey = await new ImageService(deps).promoteUploaded(1, key);
    expect(itemKey).toBe('items/1/00000000-0000-4000-8000-000000000001.jpg');
    expect(deps.storage.objects.get(itemKey)).toEqual({ body: cleaned, contentType: 'image/jpeg' });
  });
});

describe('JobService.enqueue', () => {
  const setup = () => {
    const { logger } = captureLogger();
    return {
      store: new MemoryJobStore(),
      queue: new MemoryJobQueue(),
      createId: sequentialIds(),
      now: () => new Date('2026-12-26T00:00:00.000Z'),
      logger,
    };
  };

  it('受付の状態で登録し、ジョブを指すメッセージを送る', async () => {
    const deps = setup();
    const job = await enqueueJob(deps, {
      userId: 1,
      type: 'item_analysis',
      payload: { image_keys: [key] },
      requestId: 'req-1',
    });
    expect(job).toMatchObject({ status: 'queued', userId: 1 });
    expect(await deps.store.get(1, job.jobId)).toEqual(job);
    expect(deps.queue.messages).toEqual([{ jobId: job.jobId, userId: 1, type: 'item_analysis', requestId: 'req-1' }]);
  });

  it('送れなかったら、ジョブを失敗にして 503 を投げる（待ち続けさせない）', async () => {
    const deps = setup();
    deps.queue.failWith = new ExternalServiceError('sqs');
    await expect(enqueueJob(deps, { userId: 1, type: 'suggestion', payload: {} })).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
    const [job] = [...deps.store.jobs.values()];
    expect(job).toMatchObject({ status: 'failed', failure: 'suggestion_failed' });
  });

  it('送れたのに応答だけが失われ、ワーカーが完了にしていたら、失敗にしない', async () => {
    const deps = setup();
    deps.queue.send = async (message) => {
      // SQS は受け取り、ワーカーが完了にしたが、応答が失われた
      const job = await deps.store.get(message.userId, message.jobId);
      deps.store.jobs.set(`${message.userId}:${message.jobId}`, { ...job!, status: 'completed', result: {} });
      throw new ExternalServiceError('sqs');
    };
    await expect(enqueueJob(deps, { userId: 1, type: 'suggestion', payload: {} })).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
    expect([...deps.store.jobs.values()][0]).toMatchObject({ status: 'completed' });
  });
});
