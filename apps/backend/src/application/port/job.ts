import type { Job, JobFailureCode, JobMessage } from '../../domain/job';

/** ジョブを実行する権利（同じジョブを同時に 2 つ実行しないため。#13）。 */
export type JobClaim = { job: Job; token: string };

/** claim の結果（claimed: 実行してよい、finished: 終わっている、busy: ほかで実行中、missing: 無い）。 */
export type ClaimResult =
  { state: 'claimed'; claim: JobClaim } | { state: 'finished'; job: Job } | { state: 'busy' } | { state: 'missing' };

/** 終わったときの状態の変化。 */
export type JobFinish = { status: 'completed'; result: unknown } | { status: 'failed'; failure: JobFailureCode };

/**
 * ジョブの状態の保持先（#13。実装は Valkey。保持期間付き）。
 * 本人のジョブだけを取得できるよう、ユーザー ID とジョブ ID で引く。
 */
export interface JobStore {
  create(job: Job): Promise<void>;
  get(userId: number, jobId: string): Promise<Job | null>;
  /**
   * 実行する権利を取り、処理中にする。権利には期限（leaseSeconds）を付ける（実行中に落ちても、期限の後に取り直せる）。
   * 期限は、ワーカーのタイムアウトより長く、キューの可視性タイムアウトより短くする。
   */
  claim(userId: number, jobId: string, leaseSeconds: number): Promise<ClaimResult>;
  /** 権利を持っているときだけ、完了・失敗にして権利を返す。権利を失っていたら（期限切れ）何もせず false。 */
  finish(claim: JobClaim, change: JobFinish): Promise<boolean>;
  /** 権利を返す（再試行のとき。次の配信で取り直す）。 */
  release(claim: JobClaim): Promise<void>;
  /**
   * 受付のままのジョブを失敗にする（SQS に送れなかったとき）。
   * 送れたのに応答だけが失われ、ワーカーが実行中・実行済みのことがあるため、受付のまま・実行中でないときだけ書き換える。
   * 書き換えたら true。
   */
  failQueued(job: Job, failure: JobFailureCode): Promise<boolean>;
}

/** ジョブのキュー（#13。実装は SQS）。 */
export interface JobQueue {
  send(message: JobMessage): Promise<void>;
}
