import { Hono } from 'hono';

import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { JobStore } from '../../domain/job/gateway/job-store';
import type { RateLimitStore } from '../../support/rate-limit-store';
import { createItemAnalysis } from '../../application/usecase/item-analysis/item-analyses';
import type { AppEnv, BodyOf } from '../http/env';
import { type Authenticator, requireUserId } from '../middleware/authenticate';
import { rateLimit, type RateLimitRule } from '../middleware/rate-limit';
import { validate } from '../middleware/validate';

/** 画像解析の回数の制限（ユーザーごと。外部 AI の費用・利用枠を守る。#29）。 */
export const ITEM_ANALYSIS_RATE_LIMIT: RateLimitRule = { name: 'item_analysis', limit: 20, windowSeconds: 60 * 60 };

/** アイテムの画像解析（#35）。ジョブを登録して 202 を返し、結果は GET /jobs/{job_id} で受け取ってもらう。 */
export function itemAnalysesRoute(deps: {
  authenticate: Authenticator;
  rateLimitStore: RateLimitStore;
  store: JobStore;
  queue: JobQueue;
  createId: () => string;
  now: () => Date;
}) {
  return new Hono<AppEnv>().post(
    '/item-analyses/store',
    deps.authenticate,
    rateLimit(deps.rateLimitStore, ITEM_ANALYSIS_RATE_LIMIT),
    validate('createItemAnalysis'),
    async (c) => {
      const body = c.get('input').body as BodyOf<'createItemAnalysis'>;
      const job = await createItemAnalysis(
        { ...deps, logger: c.get('logger') },
        { userId: requireUserId(c), imageKeys: body.image_keys, requestId: c.get('requestId') },
      );
      return c.json({ job_id: job.jobId, status: job.status }, 202);
    },
  );
}
