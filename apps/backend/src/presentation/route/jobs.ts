import { Hono } from 'hono';

import type { JobStore } from '../../application/port/job';
import { getJob } from '../../application/usecase/job/jobs';
import type { Job } from '../../domain/job';
import type { AppEnv } from '../http/env';
import { type Authenticator, requireUserId } from '../middleware/authenticate';

/** ジョブの応答（OpenAPI の Job）。結果は完了したときだけ、理由は失敗したときだけ含める。 */
export const toJobResponse = (job: Job) => ({
  job_id: job.jobId,
  type: job.type,
  status: job.status,
  ...(job.status === 'completed' ? { result: job.result } : {}),
  ...(job.status === 'failed' ? { message: job.failure ?? null } : {}),
});

/** 非同期ジョブの状態の問い合わせ（#13）。 */
export function jobsRoute(deps: { authenticate: Authenticator; store: JobStore }) {
  return new Hono<AppEnv>().get('/jobs/:job_id', deps.authenticate, async (c) => {
    const job = await getJob(deps, { userId: requireUserId(c), jobId: c.req.param('job_id') });
    return c.json(toJobResponse(job));
  });
}
