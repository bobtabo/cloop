import type { Context } from 'hono';

import { ItemAnalysisAddDto } from '../../application/usecase/item-analysis/dto/item-analysis-add-dto';
import { ItemAnalysisAdd } from '../../application/usecase/item-analysis/item-analysis-add';
import { JobDetailDto } from '../../application/usecase/job/dto/job-detail-dto';
import { JobDetail } from '../../application/usecase/job/job-detail';
import { JobService, type JobServiceDeps } from '../../application/usecase/job/job-service';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { JobResponse } from '../response/job-response';

export type JobControllerDeps = Omit<JobServiceDeps, 'logger'>;

/** 非同期ジョブの API（画像解析の登録・ジョブの状態の問い合わせ。#13・#35）。 */
export class JobController {
  constructor(private readonly deps: JobControllerDeps) {}

  /** リクエストのロガーを使う Service。 */
  private service(c: Context<AppEnv>): JobService {
    return new JobService({ ...this.deps, logger: c.get('logger') });
  }

  /** 画像解析のジョブを登録して 202 を返す。結果は GET /jobs/{job_id} で受け取ってもらう。 */
  async addItemAnalysis(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createItemAnalysis'>;
    const dto = new ItemAnalysisAddDto(requireUserId(c), body.image_keys, c.get('requestId'));
    const job = await new ItemAnalysisAdd(this.service(c)).execute(dto);
    return c.json(JobResponse.accepted(job), 202);
  }

  async detail(c: Context<AppEnv>) {
    const dto = new JobDetailDto(requireUserId(c), c.req.param('job_id') ?? '');
    return c.json(JobResponse.detail(await new JobDetail(this.service(c)).execute(dto)));
  }
}
