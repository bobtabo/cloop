import type { Job, JobFailureCode, JobMessage } from '../../domain/job';

/**
 * ジョブの状態の保持先（#13。実装は Valkey。保持期間付き）。
 * 本人のジョブだけを取得できるよう、ユーザー ID とジョブ ID で引く。
 */
export interface JobStore {
  create(job: Job): Promise<void>;
  get(userId: number, jobId: string): Promise<Job | null>;
  markProcessing(job: Job): Promise<Job>;
  complete(job: Job, result: unknown): Promise<Job>;
  fail(job: Job, failure: JobFailureCode): Promise<Job>;
}

/** ジョブのキュー（#13。実装は SQS）。 */
export interface JobQueue {
  send(message: JobMessage): Promise<void>;
}
