/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { JobDetailVo } from '../../domain/job/valueobject/job-detail-vo';
import type { JobDetailDto } from './dto/job-detail-dto';
import type { JobService } from './job-service';

/**
 * 本人のジョブの状態・結果を返す UseCase クラスです（#13、ほかのユーザーのジョブ・保持期間の過ぎたジョブは 404）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class JobDetail {
  /**
   * コンストラクタです。
   *
   * @param service - ジョブの Service
   */
  constructor(private readonly service: JobService) {}

  /**
   * 本人のジョブの状態・結果を返します。
   *
   * @param dto - 入力の DTO
   * @returns ジョブの状態・結果
   * @throws NotFoundError ジョブが無いとき
   */
  async execute(dto: JobDetailDto): Promise<JobDetailVo> {
    return this.service.toDetailVo(await this.service.findJob(dto.userId, dto.jobId));
  }
}
