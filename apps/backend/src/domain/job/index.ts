// 非同期ジョブ（#13）。API がジョブを登録して SQS に送り、ワーカーの Lambda が実行する。

/** ジョブの種類（OpenAPI の Job.type）。 */
export const JOB_TYPES = ['item_analysis', 'suggestion', 'suggestion_regeneration'] as const;
export type JobType = (typeof JOB_TYPES)[number];

/** ジョブの状態（受付・処理中・完了・失敗）。 */
export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

/** 失敗したときの理由（OpenAPI の Job.message。@cloop/api の JobErrorCode）。 */
export type JobFailureCode = 'analysis_failed' | 'suggestion_failed';

/** 種類ごとの失敗の理由。 */
export const JOB_FAILURE_CODES: Record<JobType, JobFailureCode> = {
  item_analysis: 'analysis_failed',
  suggestion: 'suggestion_failed',
  suggestion_regeneration: 'suggestion_failed',
};

/** ジョブの状態（Valkey に保持期間付きで保持する。#13・#23）。 */
export type Job = {
  jobId: string;
  /** 登録したユーザー（本人だけが状態・結果を取得できる）。 */
  userId: number;
  type: JobType;
  status: JobStatus;
  /** 実行に使う値（画像のキーなど。種類ごとに決める）。 */
  payload: unknown;
  /** 完了したときの結果。 */
  result?: unknown;
  /** 失敗したときの理由。 */
  failure?: JobFailureCode;
  createdAt: string;
  updatedAt: string;
};

/** SQS に送るメッセージ。ジョブの中身は Valkey にあり、メッセージはジョブを指すだけにする。 */
export type JobMessage = {
  jobId: string;
  userId: number;
  type: JobType;
  /** 登録した API のリクエスト ID（ログを追えるようにする。#49）。 */
  requestId?: string;
};

export const isJobType = (value: unknown): value is JobType => JOB_TYPES.includes(value as JobType);

/** 終わったジョブか（もう実行しない）。 */
export const isFinished = (job: Pick<Job, 'status'>): boolean => job.status === 'completed' || job.status === 'failed';
