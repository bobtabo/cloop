/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { BusinessRuleError } from '../../errors/business-rule-error';
import type { Job } from '../../domain/job';
import { isRegenerationTargetOf, type SuggestionRegenerationPayload } from '../../domain/suggestion';
import type { JobService } from '../job/job-service';
import type { SuggestionRegenerationAddDto } from './dto/suggestion-regeneration-add-dto';
import type { SuggestionService } from './suggestion-service';

/**
 * コーディネート再提案のジョブを登録する UseCase クラスです（#2・#35）。
 * 結果は GET /jobs/{job_id} で受け取ってもらいます。
 * ジョブが完了すると、直前の提案結果を更新します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionRegenerationAdd {
  /**
   * コンストラクタです。
   *
   * @param jobs - ジョブの Service
   * @param service - 提案の Service
   */
  constructor(
    private readonly jobs: JobService,
    private readonly service: SuggestionService,
  ) {}

  /**
   * 再提案のジョブを登録します。
   *
   * @param dto - 入力の DTO
   * @returns 登録したジョブ
   * @throws NotFoundError 提案結果がない（保持期間が過ぎた等）とき。
   * 提案からやり直してもらいます
   * @throws BusinessRuleError 対象の案・アイテムが、いまのアイテムで確かめた直前の提案結果にないとき（invalid_regeneration_target）
   * @throws ExternalServiceError SQS に送れなかったとき
   */
  async execute(dto: SuggestionRegenerationAddDto): Promise<Job> {
    const { set } = await this.service.findVerifiedSet(dto.userId);
    const regeneration = dto.regeneration();
    if (!isRegenerationTargetOf(set.latest, regeneration)) {
      throw new BusinessRuleError('invalid_regeneration_target');
    }
    const payload: SuggestionRegenerationPayload = { suggestionId: set.suggestionId, regeneration };
    return this.jobs.enqueue({
      userId: dto.userId,
      type: 'suggestion_regeneration',
      payload,
      requestId: dto.requestId,
    });
  }
}
