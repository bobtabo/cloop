/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { BusinessRuleError } from '../../support/errors/business-rule-error';
import { isUploadKeyOf } from '../../domain/image';
import { type ItemAnalysisPayload, MAX_ANALYSIS_IMAGES } from '../../domain/item-analysis';
import type { Job } from '../../domain/job';
import type { JobService } from '../job/job-service';
import type { ItemAnalysisAddDto } from './dto/item-analysis-add-dto';

/**
 * 画像解析のジョブを登録する UseCase クラスです（#35）。結果は GET /jobs/{job_id} で受け取ってもらいます。
 *
 * 画像は本人の一時領域のキーだけを受け付けます。同じキーが重なっていたら 1 つにまとめます。
 * 画像の中身はジョブで確かめます（読めなければジョブを失敗にします）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemAnalysisAdd {
  /**
   * コンストラクタです。
   *
   * @param jobs - ジョブの Service
   */
  constructor(private readonly jobs: JobService) {}

  /**
   * 画像解析のジョブを登録します。
   *
   * @param dto - 入力の DTO
   * @returns 登録したジョブ
   * @throws BusinessRuleError ほかのユーザーのキー・形の違うキーのとき（image_not_found）
   * @throws ExternalServiceError SQS に送れなかったとき
   */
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
