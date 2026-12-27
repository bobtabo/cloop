/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { BusinessRuleError } from '../../../src/errors/business-rule-error';
import { ExternalServiceError } from '../../../src/errors/external-service-error';
import { InvalidAiOutputError } from '../../../src/errors/invalid-ai-output-error';
import type { RatioBox } from '../../../src/domain/item-analysis';
import type { Job } from '../../../src/domain/job';
import { StubItemImageAnalyzer } from '../../../src/infrastructure/gateway/stub/stub-item-image-analyzer';
import { MemoryImageStorage, MemoryJobQueue, MemoryJobStore } from '../../helpers/fakes';
import { captureLogger, sequentialIds } from '../../helpers/test-helpers';
import type { ItemImageAnalyzer } from '../../../src/domain/item-analysis/gateway/item-image-analyzer';
import type { ImageProcessor } from '../../../src/domain/image/gateway/image-processor';
import type { ImageSanitizer } from '../../../src/domain/image/gateway/image-sanitizer';
import type { Logger } from '../../../src/support/logging/logger';
import { JobService, type JobServiceDeps } from '../../../src/application/job/job-service';
import { ItemAnalysisAddDto } from '../../../src/application/item-analysis/dto/item-analysis-add-dto';
import { ItemAnalysisRunDto } from '../../../src/application/item-analysis/dto/item-analysis-run-dto';
import { ItemAnalysisAdd } from '../../../src/application/item-analysis/item-analysis-add';
import { ItemAnalysisRun } from '../../../src/application/item-analysis/item-analysis-run';
import {
  ItemAnalysisService,
  type ItemAnalysisServiceDeps,
} from '../../../src/application/item-analysis/item-analysis-service';

const createItemAnalysis = (
  deps: Omit<JobServiceDeps, 'imageUrlSigner'>,
  input: { userId: number; imageKeys: readonly string[]; requestId?: string },
) =>
  new ItemAnalysisAdd(new JobService({ ...deps, imageUrlSigner: { sign: (key) => Promise.resolve(key) } })).execute(
    new ItemAnalysisAddDto(input.userId, input.imageKeys, input.requestId),
  );

const analyzeItemImages = (deps: ItemAnalysisServiceDeps & { logger: Logger }, job: Job) =>
  new ItemAnalysisRun(new ItemAnalysisService(deps), deps.logger).execute(new ItemAnalysisRunDto(job));

const KEY_A = 'uploads/1/0f8e3c2a-1b2c-4d3e-8f90-00000000000a.jpg';
const KEY_B = 'uploads/1/0f8e3c2a-1b2c-4d3e-8f90-00000000000b.jpg';

describe('ItemAnalysisAdd', () => {
  const setup = () => {
    const store = new MemoryJobStore();
    const queue = new MemoryJobQueue();
    const deps = {
      store,
      queue,
      createId: () => '0f8e3c2a-1b2c-4d3e-8f90-123456789abc',
      now: () => new Date('2026-12-26T00:00:00.000Z'),
      logger: captureLogger().logger,
    };
    return { deps, store, queue };
  };

  it('本人の一時領域の画像のキーで、画像解析のジョブを登録する（重なったキーはまとめる）', async () => {
    const { deps, queue } = setup();
    const job = await createItemAnalysis(deps, { userId: 1, imageKeys: [KEY_A, KEY_B, KEY_A], requestId: 'req-1' });
    expect(job).toMatchObject({ type: 'item_analysis', status: 'queued', payload: { imageKeys: [KEY_A, KEY_B] } });
    expect(queue.messages).toEqual([{ jobId: job.jobId, userId: 1, type: 'item_analysis', requestId: 'req-1' }]);
  });

  it('ほかのユーザーのキー・保存領域のキー・形の違うキーは 400（image_not_found）', async () => {
    const { deps, queue } = setup();
    for (const key of ['uploads/2/0f8e3c2a-1b2c-4d3e-8f90-00000000000a.jpg', 'items/1/x.jpg', '../secret']) {
      await expect(createItemAnalysis(deps, { userId: 1, imageKeys: [KEY_A, key] })).rejects.toMatchObject({
        code: 'image_not_found',
      });
    }
    expect(queue.messages).toEqual([]);
  });

  it('枚数は 1〜10 枚', async () => {
    const { deps } = setup();
    await expect(createItemAnalysis(deps, { userId: 1, imageKeys: [] })).rejects.toBeInstanceOf(BusinessRuleError);
    const keys = Array.from(
      { length: 11 },
      (_, i) => `uploads/1/0f8e3c2a-1b2c-4d3e-8f90-${String(i).padStart(12, '0')}.jpg`,
    );
    await expect(createItemAnalysis(deps, { userId: 1, imageKeys: keys })).rejects.toBeInstanceOf(BusinessRuleError);
  });
});

describe('ItemAnalysisRun', () => {
  /** 画像の中身を確かめない（JPEG の扱いは各実装のテストで確かめる）。 */
  const sanitizer: ImageSanitizer = { sanitize: (image) => Uint8Array.from([...image, 0]) };
  /** 向きの反映・縮小は印を付け（9：向きを反映、8：縮小）、切り出しは矩形を文字にして返す。 */
  const processor: ImageProcessor & { crops: { image: number[]; box: RatioBox }[] } = {
    crops: [],
    prepare: (image) => ({ image: Uint8Array.from([...image, 9]), preview: Uint8Array.from([...image, 9, 8]) }),
    crop(image, boxes) {
      return boxes.map((box) => {
        this.crops.push({ image: Array.from(image), box });
        return new TextEncoder().encode(JSON.stringify(box));
      });
    },
  };

  const job = (imageKeys: string[], userId = 1): Job => ({
    jobId: '0f8e3c2a-1b2c-4d3e-8f90-123456789abc',
    userId,
    type: 'item_analysis',
    status: 'processing',
    payload: { imageKeys },
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
  });

  const setup = async (analyzer: ItemImageAnalyzer) => {
    const storage = new MemoryImageStorage();
    await storage.write(KEY_A, Uint8Array.of(1), 'image/jpeg');
    await storage.write(KEY_B, Uint8Array.of(2), 'image/jpeg');
    processor.crops.length = 0;
    const { logger, lines } = captureLogger();
    return { storage, lines, deps: { storage, sanitizer, processor, analyzer, createId: sequentialIds(), logger } };
  };

  it('EXIF を除いて向きを反映・縮小した画像をまとめて送り、元の大きさの画像から余白を足して切り出す（代表が先頭）', async () => {
    let sent: readonly Uint8Array[] = [];
    const analyzer: ItemImageAnalyzer = {
      analyze: (images) => {
        sent = images;
        return Promise.resolve({
          items: [
            {
              name: 'デニムパンツ',
              category: 'bottoms',
              color: 'blue',
              pattern: null,
              material: 'デニム',
              thickness: null,
              size: null,
              brand: null,
              appearances: [
                { image: 0, box_2d: [200, 200, 600, 600] },
                { image: 1, box_2d: [0, 0, 1000, 1000] },
              ],
              best: 1,
            },
          ],
        });
      },
    };
    const { storage, deps, lines } = await setup(analyzer);
    const result = await analyzeItemImages(deps, job([KEY_A, KEY_B]));

    expect(sent.map((image) => Array.from(image))).toEqual([
      [1, 0, 9, 8],
      [2, 0, 9, 8],
    ]);
    expect(processor.crops.map((crop) => crop.image)).toEqual([
      [1, 0, 9],
      [2, 0, 9],
    ]);
    expect(result).toEqual({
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
          imageKeys: [
            'uploads/1/00000000-0000-4000-8000-000000000001.jpg',
            'uploads/1/00000000-0000-4000-8000-000000000002.jpg',
          ],
        },
      ],
    });
    // 代表（画像 1 の全体）を先頭に保存し、余白は画像の範囲に収める
    const representative = storage.objects.get('uploads/1/00000000-0000-4000-8000-000000000001.jpg')!;
    expect(JSON.parse(new TextDecoder().decode(representative.body))).toEqual({ x: 0, y: 0, width: 1, height: 1 });
    expect(representative.contentType).toBe('image/jpeg');
    const second = JSON.parse(
      new TextDecoder().decode(storage.objects.get('uploads/1/00000000-0000-4000-8000-000000000002.jpg')!.body),
    ) as RatioBox;
    expect(second.x).toBeCloseTo(0.18);
    expect(second.width).toBeCloseTo(0.44);
    expect(lines.find((line) => line.message === 'item_analysis_detected')).toMatchObject({
      image_count: 2,
      detected_count: 1,
      crop_count: 2,
    });
  });

  it('偽物（スタブ）では、画像ごとに 1 つのアイテムを検出したことにする', async () => {
    const { deps } = await setup(new StubItemImageAnalyzer());
    const result = await analyzeItemImages(deps, job([KEY_A, KEY_B]));
    expect(result.detectedItems).toHaveLength(2);
    expect(result.detectedItems[0]).toMatchObject({ category: 'tops', color: null, imageKeys: [expect.any(String)] });
  });

  it('検出 0 件は空の結果で完了する', async () => {
    const { deps } = await setup({ analyze: () => Promise.resolve({ items: [] }) });
    expect(await analyzeItemImages(deps, job([KEY_A]))).toEqual({ detectedItems: [] });
  });

  it('応答の検証の違反は、再試行する一時的な失敗', async () => {
    const { deps } = await setup({ analyze: () => Promise.resolve({ items: [{ name: 'x', category: 'hat' }] }) });
    const error = await analyzeItemImages(deps, job([KEY_A])).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(InvalidAiOutputError);
    expect(error).toBeInstanceOf(ExternalServiceError);
  });

  it('読めない画像（期限切れ・ほかのユーザー）は、AI に送らずに再試行しない失敗', async () => {
    let called = false;
    const { deps } = await setup({
      analyze: () => {
        called = true;
        return Promise.resolve({ items: [] });
      },
    });
    await expect(
      analyzeItemImages(deps, job(['uploads/1/0f8e3c2a-1b2c-4d3e-8f90-000000000099.jpg'])),
    ).rejects.toMatchObject({
      code: 'image_not_found',
    });
    await expect(analyzeItemImages(deps, job([KEY_A], 2))).rejects.toBeInstanceOf(BusinessRuleError);
    expect(called).toBe(false);
  });
});
