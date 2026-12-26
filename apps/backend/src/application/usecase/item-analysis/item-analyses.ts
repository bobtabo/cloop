import { BusinessRuleError } from '../../../domain/error';
import { isUploadKeyOf, uploadImageKey } from '../../../domain/image';
import {
  ANALYSIS_PREVIEW_MAX_SIDE,
  cropBox,
  type ItemAnalysisPayload,
  type ItemAnalysisResult,
  MAX_ANALYSIS_IMAGES,
  parseItemAnalysis,
} from '../../../domain/item-analysis';
import type { Job } from '../../../domain/job';
import type { ItemImageAnalyzer } from '../../../domain/item-analysis/gateway/item-image-analyzer';
import type { ImageProcessor } from '../../../domain/image/gateway/image-processor';
import type { Logger } from '../../../support/logger';
import type { ImageSanitizer } from '../../../domain/image/gateway/image-sanitizer';
import type { ImageStorage } from '../../../domain/image/gateway/image-storage';
import { ImageService } from '../image/image-service';
import { enqueueJob, type JobDeps } from '../job/jobs';

/**
 * 画像解析のジョブを登録する（#35）。結果は GET /jobs/{job_id} で受け取ってもらう。
 * 画像は本人の一時領域のキーだけを受け付ける（ほかのユーザーのキー・形の違うキーは 400 image_not_found）。
 * 同じキーが重なっていたら 1 つにまとめる。画像の中身はジョブで確かめる（読めなければジョブを失敗にする）。
 */
export async function createItemAnalysis(
  deps: JobDeps & { logger: Logger },
  input: { userId: number; imageKeys: readonly string[]; requestId?: string },
): Promise<Job> {
  const imageKeys = [...new Set(input.imageKeys)];
  if (imageKeys.length === 0 || imageKeys.length > MAX_ANALYSIS_IMAGES) {
    throw new BusinessRuleError('image_not_found', `画像は 1〜${MAX_ANALYSIS_IMAGES} 枚にしてください`);
  }
  if (!imageKeys.every((key) => isUploadKeyOf(input.userId, key))) {
    throw new BusinessRuleError('image_not_found');
  }
  const payload: ItemAnalysisPayload = { imageKeys };
  return enqueueJob(deps, { userId: input.userId, type: 'item_analysis', payload, requestId: input.requestId });
}

export type AnalyzeItemImagesDeps = {
  storage: ImageStorage;
  sanitizer: ImageSanitizer;
  processor: ImageProcessor;
  analyzer: ItemImageAnalyzer;
  createId: () => string;
  logger: Logger;
};

const isPayload = (value: unknown): value is ItemAnalysisPayload =>
  typeof value === 'object' &&
  value !== null &&
  Array.isArray((value as ItemAnalysisPayload).imageKeys) &&
  (value as ItemAnalysisPayload).imageKeys.every((key) => typeof key === 'string');

/**
 * 画像解析のジョブの処理（#35「AI 画像解析」）。
 * 1. 一時領域の画像を、EXIF を除いて形式を確かめてから読み（#24）、向きを画素に反映する（AI に送るものは縮める）
 * 2. すべての画像をまとめて 1 回で AI に送り、服の検出・同じ服のまとめ・属性の判定をさせる
 * 3. 応答を確かめ（違反は再試行）、服が写っている場所ごとに余白を足して切り出し、一時領域に保存する
 * 検出 0 件は空の結果で完了する。読めない画像（期限切れ・ほかのユーザー・壊れた画像）は、再試行せずに失敗にする。
 */
export async function analyzeItemImages(deps: AnalyzeItemImagesDeps, job: Job): Promise<ItemAnalysisResult> {
  if (!isPayload(job.payload)) {
    throw new Error('画像解析のジョブの値の形が違います');
  }
  const imageService = new ImageService(deps);
  const images: Uint8Array[] = [];
  const previews: Uint8Array[] = [];
  for (const imageKey of job.payload.imageKeys) {
    const prepared = deps.processor.prepare(
      await imageService.loadUploaded(job.userId, imageKey),
      ANALYSIS_PREVIEW_MAX_SIDE,
    );
    images.push(prepared.image);
    previews.push(prepared.preview);
  }

  // AI には縮めた画像を送り、切り出しは元の大きさの画像から行う（矩形は比率のため、どちらにも当てはまる）
  const detected = parseItemAnalysis(await deps.analyzer.analyze(previews), images.length);

  // 画像ごとに、写っている服をまとめて切り出す（デコードを画像ごとに 1 回で済ませる）
  const crops = new Map<string, Uint8Array>();
  images.forEach((image, imageIndex) => {
    const targets = detected.flatMap((item, itemIndex) =>
      item.appearances.flatMap((appearance, appearanceIndex) =>
        appearance.imageIndex === imageIndex ? [{ id: `${itemIndex}:${appearanceIndex}`, box: appearance.box }] : [],
      ),
    );
    const cropped = deps.processor.crop(
      image,
      targets.map((target) => cropBox(target.box)),
    );
    targets.forEach((target, index) => crops.set(target.id, cropped[index]!));
  });

  const detectedItems: ItemAnalysisResult['detectedItems'] = [];
  for (const [itemIndex, { appearances, ...attributes }] of detected.entries()) {
    const imageKeys: string[] = [];
    for (const appearanceIndex of appearances.keys()) {
      // 切り出した画像も一時領域に置き、登録を確定したときに保存領域へ移す（#24）
      const key = uploadImageKey(job.userId, deps.createId());
      await deps.storage.write(key, crops.get(`${itemIndex}:${appearanceIndex}`)!, 'image/jpeg');
      imageKeys.push(key);
    }
    detectedItems.push({ ...attributes, imageKeys });
  }
  deps.logger.info('item_analysis_detected', {
    image_count: images.length,
    detected_count: detectedItems.length,
    crop_count: detectedItems.reduce((total, item) => total + item.imageKeys.length, 0),
  });
  return { detectedItems };
}
