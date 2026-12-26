import type { JobDetailVo } from '../../../domain/job/valueobject/job-detail-vo';
import type { JobDetailDto } from './dto/job-detail-dto';
import type { JobService } from './job-service';

/** 本人のジョブの状態・結果（#13。ほかのユーザーのジョブ・保持期間の過ぎたジョブは 404）。 */
export class JobDetail {
  constructor(private readonly service: JobService) {}

  async execute(dto: JobDetailDto): Promise<JobDetailVo> {
    return this.service.toDetailVo(await this.service.findJob(dto.userId, dto.jobId));
  }
}
