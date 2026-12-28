/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Job } from '../../domain/job';
import type { SuggestionPayload } from '../../domain/suggestion';
import type { JobService } from '../job/job-service';
import type { SuggestionAddDto } from './dto/suggestion-add-dto';
import type { SuggestionService } from './suggestion-service';

/**
 * コーディネート提案のジョブを登録する UseCase クラスです（#2・#35）。
 * 結果は GET /jobs/{job_id} で受け取ってもらいます。
 * 条件（対象日・活動地域・着たいアイテム・避けたいアイテム）を確かめてから登録します。
 * ジョブが完了すると、ユーザーの提案結果（初回と直前の 1 組）を置き換えます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionAdd {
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
   * 提案のジョブを登録します。
   *
   * @param dto - 入力の DTO
   * @returns 登録したジョブ
   * @throws BusinessRuleError 条件が正しくないとき（date_out_of_range・region_not_set・conflicting_items・invalid_item）
   * @throws ExternalServiceError SQS に送れなかったとき
   */
  async execute(dto: SuggestionAddDto): Promise<Job> {
    const condition = await this.service.resolveCondition(dto.userId, dto);
    const payload: SuggestionPayload = { condition };
    return this.jobs.enqueue({ userId: dto.userId, type: 'suggestion', payload, requestId: dto.requestId });
  }
}
