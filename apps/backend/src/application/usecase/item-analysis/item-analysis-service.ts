import { uploadImageKey } from '../../../domain/image';
import type { ImageProcessor } from '../../../domain/image/gateway/image-processor';
import {
  ANALYSIS_PREVIEW_MAX_SIDE,
  type DetectedItem,
  parseItemAnalysis,
  type RatioBox,
} from '../../../domain/item-analysis';
import type { ItemImageAnalyzer } from '../../../domain/item-analysis/gateway/item-image-analyzer';
import { ImageService, type ImageServiceDeps } from '../image/image-service';

export type ItemAnalysisServiceDeps = ImageServiceDeps & { processor: ImageProcessor; analyzer: ItemImageAnalyzer };

/** AI 画像解析のユースケースに共通の処理（#35）。 */
export class ItemAnalysisService {
  private readonly images: ImageService;

  constructor(private readonly deps: ItemAnalysisServiceDeps) {
    this.images = new ImageService(deps);
  }

  /**
   * 一時領域の画像を、EXIF を除いて形式を確かめてから読み（#24）、向きを画素に反映する。
   * image は切り出しに使う元の大きさ、preview は AI に送る縮めた画像。
   */
  async prepare(userId: number, imageKey: string): Promise<{ image: Uint8Array; preview: Uint8Array }> {
    return this.deps.processor.prepare(await this.images.loadUploaded(userId, imageKey), ANALYSIS_PREVIEW_MAX_SIDE);
  }

  /** すべての画像をまとめて 1 回で AI に送り、応答を確かめる（違反は InvalidAiOutputError。ジョブを再試行する）。 */
  async detect(previews: readonly Uint8Array[]): Promise<DetectedItem[]> {
    return parseItemAnalysis(await this.deps.analyzer.analyze(previews), previews.length);
  }

  /** 比率の矩形ごとに切り出す（デコードは画像ごとに 1 回）。 */
  crop(image: Uint8Array, boxes: readonly RatioBox[]): Uint8Array[] {
    return this.deps.processor.crop(image, boxes);
  }

  /** 切り出した画像を一時領域に置き、キーを返す（登録を確定したときに保存領域へ移す。#24）。 */
  async saveCrop(userId: number, image: Uint8Array): Promise<string> {
    const key = uploadImageKey(userId, this.deps.createId());
    await this.deps.storage.write(key, image, 'image/jpeg');
    return key;
  }
}
