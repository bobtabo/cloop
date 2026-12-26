import { BusinessRuleError } from '../../../domain/error';
import { isUploadKeyOf } from '../../../domain/image';
import { type ItemAnalysisPayload, MAX_ANALYSIS_IMAGES } from '../../../domain/item-analysis';
import type { Job } from '../../../domain/job';
import type { JobService } from '../job/job-service';
import type { ItemAnalysisAddDto } from './dto/item-analysis-add-dto';

/**
 * 画像解析のジョブを登録する（#35）。結果は GET /jobs/{job_id} で受け取ってもらう。
 * 画像は本人の一時領域のキーだけを受け付ける（ほかのユーザーのキー・形の違うキーは 400 image_not_found）。
 * 同じキーが重なっていたら 1 つにまとめる。画像の中身はジョブで確かめる（読めなければジョブを失敗にする）。
 */
export class ItemAnalysisAdd {
  constructor(private readonly jobs: JobService) {}

  async execute(dto: ItemAnalysisAddDto): Promise<Job> {
    const imageKeys = [...new Set(dto.imageKeys)];
    if (imageKeys.length === 0 || imageKeys.length > MAX_ANALYSIS_IMAGES) {
      throw new BusinessRuleError('image_not_found', `画像は 1〜${MAX_ANALYSIS_IMAGES} 枚にしてください`);
    }
    if (!imageKeys.every((key) => isUploadKeyOf(dto.userId, key))) {
      throw new BusinessRuleError('image_not_found');
    }
    const payload: ItemAnalysisPayload = { imageKeys };
    return this.jobs.enqueue({ userId: dto.userId, type: 'item_analysis', payload, requestId: dto.requestId });
  }
}
