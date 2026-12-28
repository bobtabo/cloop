/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { uploadImageKey } from '../../domain/image';
import type { ImageProcessor } from '../../domain/image/gateway/image-processor';
import {
  ANALYSIS_PREVIEW_MAX_SIDE,
  type DetectedItem,
  parseItemAnalysis,
  type RatioBox,
} from '../../domain/item-analysis';
import type { ItemImageAnalyzer } from '../../domain/item-analysis/gateway/item-image-analyzer';
import { ImageService, type ImageServiceDeps } from '../image/image-service';

export type ItemAnalysisServiceDeps = ImageServiceDeps & { processor: ImageProcessor; analyzer: ItemImageAnalyzer };

/**
 * AI 画像解析のユースケースに共通の処理をまとめる Service クラスです（#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemAnalysisService {
  private readonly images: ImageService;

  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: ItemAnalysisServiceDeps) {
    this.images = new ImageService(deps);
  }

  /**
   * 一時領域の画像を、EXIF を除いて形式を確かめてから読み（#24）、向きを画素に反映します。
   *
   * @param userId - ユーザー ID
   * @param imageKey - 画像のキー
   * @returns image（切り出しに使う元の大きさの画像）と preview（AI に送る縮めた画像）
   * @throws BusinessRuleError 画像が読めないとき（image_not_found）
   */
  async prepare(userId: number, imageKey: string): Promise<{ image: Uint8Array; preview: Uint8Array }> {
    return this.deps.processor.prepare(await this.images.loadUploaded(userId, imageKey), ANALYSIS_PREVIEW_MAX_SIDE);
  }

  /**
   * すべての画像をまとめて 1 回で AI に送り、応答を確かめます。
   *
   * @param previews - AI に送る画像
   * @returns 検出した服の一覧
   * @throws InvalidAiOutputError 応答が決めた形でないとき（ジョブを再試行する）
   */
  async detect(previews: readonly Uint8Array[]): Promise<DetectedItem[]> {
    return parseItemAnalysis(await this.deps.analyzer.analyze(previews), previews.length);
  }

  /**
   * 比率の矩形ごとに切り出します（デコードは画像ごとに 1 回）。
   *
   * @param image - 切り出す元の画像
   * @param boxes - 切り出す範囲の一覧
   * @returns 矩形ごとの JPEG
   */
  crop(image: Uint8Array, boxes: readonly RatioBox[]): Uint8Array[] {
    return this.deps.processor.crop(image, boxes);
  }

  /**
   * 切り出した画像を一時領域に置きます（登録を確定したときに保存領域へ移します、#24）。
   *
   * @param userId - ユーザー ID
   * @param image - 切り出した画像
   * @returns 画像のキー
   */
  async saveCrop(userId: number, image: Uint8Array): Promise<string> {
    const key = uploadImageKey(userId, this.deps.createId());
    await this.deps.storage.write(key, image, 'image/jpeg');
    return key;
  }
}
