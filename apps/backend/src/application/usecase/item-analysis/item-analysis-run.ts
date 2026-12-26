import { cropBox, type ItemAnalysisPayload, type ItemAnalysisResult } from '../../../domain/item-analysis';
import type { Logger } from '../../../support/logging/logger';
import type { ItemAnalysisRunDto } from './dto/item-analysis-run-dto';
import type { ItemAnalysisService } from './item-analysis-service';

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
export class ItemAnalysisRun {
  constructor(
    private readonly service: ItemAnalysisService,
    private readonly logger: Logger,
  ) {}

  async execute(dto: ItemAnalysisRunDto): Promise<ItemAnalysisResult> {
    const { job } = dto;
    if (!isPayload(job.payload)) {
      throw new Error('画像解析のジョブの値の形が違います');
    }
    const images: Uint8Array[] = [];
    const previews: Uint8Array[] = [];
    for (const imageKey of job.payload.imageKeys) {
      const prepared = await this.service.prepare(job.userId, imageKey);
      images.push(prepared.image);
      previews.push(prepared.preview);
    }

    // AI には縮めた画像を送り、切り出しは元の大きさの画像から行う（矩形は比率のため、どちらにも当てはまる）
    const detected = await this.service.detect(previews);

    // 画像ごとに、写っている服をまとめて切り出す（デコードを画像ごとに 1 回で済ませる）
    const crops = new Map<string, Uint8Array>();
    images.forEach((image, imageIndex) => {
      const targets = detected.flatMap((item, itemIndex) =>
        item.appearances.flatMap((appearance, appearanceIndex) =>
          appearance.imageIndex === imageIndex ? [{ id: `${itemIndex}:${appearanceIndex}`, box: appearance.box }] : [],
        ),
      );
      const cropped = this.service.crop(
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
        imageKeys.push(await this.service.saveCrop(job.userId, crops.get(`${itemIndex}:${appearanceIndex}`)!));
      }
      detectedItems.push({ ...attributes, imageKeys });
    }
    this.logger.info('item_analysis_detected', {
      image_count: images.length,
      detected_count: detectedItems.length,
      crop_count: detectedItems.reduce((total, item) => total + item.imageKeys.length, 0),
    });
    return { detectedItems };
  }
}
