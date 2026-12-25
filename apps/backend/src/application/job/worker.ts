import { ExternalServiceError } from '../../domain/error';
import { isFinished, type Job, JOB_FAILURE_CODES, type JobMessage, type JobType } from '../../domain/job';
import type { JobStore } from '../port/job';
import type { Logger } from '../port/logger';

/** ジョブの種類ごとの処理。結果を返す（ジョブの状態に保持する）。 */
export type JobHandler = (job: Job) => Promise<unknown>;
export type JobHandlers = Partial<Record<JobType, JobHandler>>;

/** メッセージの扱い（done: キューから消す、retry: 間を空けて再配信させる）。 */
export type JobOutcome = { action: 'done' } | { action: 'retry'; delaySeconds: number };

export type JobWorkerOptions = {
  /** デッドレターキューに移すまでの受信回数（SQS の maxReceiveCount と合わせる）。 */
  maxReceiveCount: number;
  /** 再試行の間隔（秒）。回数ごとに延ばす。 */
  retryDelaySeconds?: (receiveCount: number) => number;
};

/** 一時的な失敗か（外部 API のタイムアウト・レート制限など。SQS の再配信で再試行する。#13）。 */
const isTransient = (error: unknown): boolean => error instanceof ExternalServiceError;

const defaultRetryDelay = (receiveCount: number) => Math.min(10 * 2 ** (receiveCount - 1), 300);

/**
 * ジョブを実行する（#13）。
 * - SQS は同じメッセージを複数回届けることがあるため、終わったジョブは実行しない
 * - 一時的な失敗は、回数の上限まで再試行する。上限に達したら、ジョブを失敗にしてデッドレターキューに移す
 * - それ以外の失敗（受け付けられない画像など）は、再試行しても変わらないため、すぐにジョブを失敗にする
 */
export function createJobWorker(
  deps: { store: JobStore; handlers: JobHandlers; logger: Logger },
  options: JobWorkerOptions,
) {
  const retryDelay = options.retryDelaySeconds ?? defaultRetryDelay;

  return async function processJob(message: JobMessage, receiveCount: number): Promise<JobOutcome> {
    const { logger } = deps;
    const job = await deps.store.get(message.userId, message.jobId);
    if (!job) {
      // 保持期間が過ぎた（問い合わせても 404 になる）ジョブは実行しない
      logger.warn('job_not_found', { job_type: message.type });
      return { action: 'done' };
    }
    if (isFinished(job)) {
      logger.info('job_already_finished', { job_status: job.status });
      return { action: 'done' };
    }
    const handler = deps.handlers[job.type];
    if (!handler) {
      logger.error('job_handler_not_found', { job_type: job.type });
      await deps.store.fail(job, JOB_FAILURE_CODES[job.type]);
      return { action: 'done' };
    }

    const started = Date.now();
    const processing = await deps.store.markProcessing(job);
    logger.info('job_started', { job_type: job.type, receive_count: receiveCount });
    try {
      const result = await handler(processing);
      await deps.store.complete(processing, result);
      logger.info('job_completed', { job_type: job.type, duration_ms: Date.now() - started });
      return { action: 'done' };
    } catch (error) {
      const fields = { job_type: job.type, receive_count: receiveCount, duration_ms: Date.now() - started, error };
      if (isTransient(error) && receiveCount < options.maxReceiveCount) {
        logger.warn('job_retry', fields);
        return { action: 'retry', delaySeconds: retryDelay(receiveCount) };
      }
      await deps.store.fail(processing, JOB_FAILURE_CODES[job.type]);
      if (isTransient(error)) {
        // 再試行の上限に達した。メッセージはデッドレターキューに移す（監視で検知する。#50）
        logger.error('job_failed', { ...fields, dead_letter: true });
        return { action: 'retry', delaySeconds: 0 };
      }
      logger.error('job_failed', fields);
      return { action: 'done' };
    }
  };
}

export type ProcessJob = ReturnType<typeof createJobWorker>;
