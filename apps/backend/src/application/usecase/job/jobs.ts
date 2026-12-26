import { NotFoundError } from '../../../domain/error';
import { type Job, JOB_FAILURE_CODES, type JobMessage, type JobType } from '../../../domain/job';
import type { JobQueue } from '../../../domain/job/gateway/job-queue';
import type { JobStore } from '../../../domain/job/gateway/job-store';
import type { Logger } from '../../../support/logger';

const JOB_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type JobDeps = { store: JobStore; queue: JobQueue; createId: () => string; now: () => Date };

/**
 * ジョブを登録して SQS に送る（#13）。すぐにジョブ ID を返し、結果は getJob で問い合わせてもらう。
 * SQS に送れなかったら、ジョブを失敗にして ExternalServiceError（503）を投げる。
 */
export async function enqueueJob(
  deps: JobDeps & { logger: Logger },
  input: { userId: number; type: JobType; payload: unknown; requestId?: string },
): Promise<Job> {
  const now = deps.now().toISOString();
  const job: Job = {
    jobId: deps.createId(),
    userId: input.userId,
    type: input.type,
    status: 'queued',
    payload: input.payload,
    createdAt: now,
    updatedAt: now,
  };
  await deps.store.create(job);
  const message: JobMessage = { jobId: job.jobId, userId: job.userId, type: job.type, requestId: input.requestId };
  try {
    await deps.queue.send(message);
  } catch (error) {
    // 送れなかったジョブは実行されないため、問い合わせても待ち続けないよう失敗にしておく
    // 送れたのに応答だけが失われたときは、ワーカーが実行中・実行済みのため、書き換えない（failQueued が確かめる）
    const failed = await deps.store.failQueued(job, JOB_FAILURE_CODES[job.type]).catch((failError: unknown) => {
      deps.logger.warn('job_fail_after_enqueue_error', { job_id: job.jobId, error: failError });
      return false;
    });
    if (!failed) deps.logger.warn('job_enqueue_error_job_kept', { job_id: job.jobId });
    throw error;
  }
  deps.logger.info('job_enqueued', { job_id: job.jobId, job_type: job.type });
  return job;
}

/** 本人のジョブの状態・結果（ほかのユーザーのジョブ・保持期間の過ぎたジョブは 404）。 */
export async function getJob(deps: Pick<JobDeps, 'store'>, input: { userId: number; jobId: string }): Promise<Job> {
  if (!JOB_ID.test(input.jobId)) {
    throw new NotFoundError();
  }
  const job = await deps.store.get(input.userId, input.jobId);
  if (!job) {
    throw new NotFoundError();
  }
  return job;
}
