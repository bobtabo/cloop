/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import type { RateLimitStore } from '../../support/cache/rate-limit-store';
import { JobController, type JobControllerDeps } from '../controller/job-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { rateLimit, type RateLimitRule } from '../middleware/rate-limit';
import { validate } from '../middleware/validate';

/** 画像解析の回数の制限（ユーザーごと、外部 AI の費用・利用枠を守る、#29）。 */
export const ITEM_ANALYSIS_RATE_LIMIT: RateLimitRule = { name: 'item_analysis', limit: 20, windowSeconds: 60 * 60 };

/**
 * 非同期ジョブのルート（画像解析の登録・ジョブの状態の問い合わせ、#13・#35）を作ります。
 *
 * @param deps - Controller の部品・認証のミドルウェア・回数制限の数え先
 * @returns ルート
 */
export function jobRoute(deps: JobControllerDeps & { authenticate: Authenticator; rateLimitStore: RateLimitStore }) {
  const controller = new JobController(deps);
  return new Hono<AppEnv>()
    .post(
      '/item-analyses/store',
      deps.authenticate,
      rateLimit(deps.rateLimitStore, ITEM_ANALYSIS_RATE_LIMIT),
      validate('createItemAnalysis'),
      (c) => controller.addItemAnalysis(c),
    )
    .get('/jobs/:job_id', deps.authenticate, (c) => controller.detail(c));
}
