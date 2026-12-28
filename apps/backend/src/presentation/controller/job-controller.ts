/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { ItemAnalysisAddDto } from '../../application/item-analysis/dto/item-analysis-add-dto';
import { ItemAnalysisAdd } from '../../application/item-analysis/item-analysis-add';
import { JobDetailDto } from '../../application/job/dto/job-detail-dto';
import { JobDetail } from '../../application/job/job-detail';
import { JobService, type JobServiceDeps } from '../../application/job/job-service';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { JobResponse } from '../response/job-response';

export type JobControllerDeps = Omit<JobServiceDeps, 'logger'>;

/**
 * 非同期ジョブの API（画像解析の登録・ジョブの状態の問い合わせ、#13・#35）の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class JobController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: JobControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - リクエストのコンテキスト
   * @returns ジョブの Service
   */
  private service(c: Context<AppEnv>): JobService {
    return new JobService({ ...this.deps, logger: c.get('logger') });
  }

  /**
   * 画像解析のジョブを登録して 202 を返します。
   * 結果は GET /jobs/{job_id} で受け取ってもらいます。
   *
   * @param c - リクエストのコンテキスト
   * @returns 受け付けたジョブの応答
   */
  async addItemAnalysis(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createItemAnalysis'>;
    const dto = new ItemAnalysisAddDto(requireUserId(c), body.image_keys, c.get('requestId'));
    const job = await new ItemAnalysisAdd(this.service(c)).execute(dto);
    return c.json(JobResponse.accepted(job), 202);
  }

  /**
   * ジョブの状態・結果を返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns ジョブの応答
   */
  async detail(c: Context<AppEnv>) {
    const dto = new JobDetailDto(requireUserId(c), c.req.param('job_id') ?? '');
    return c.json(JobResponse.detail(await new JobDetail(this.service(c)).execute(dto)));
  }
}
