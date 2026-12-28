/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Job, JobFailureCode } from '../job';

/** ジョブを実行する権利（同じジョブを同時に 2 つ実行しないため、#13）。 */
export type JobClaim = { job: Job; token: string };

/** claim の結果（claimed: 実行してよい、finished: 終わっている、busy: ほかで実行中、missing: 無い）。 */
export type ClaimResult =
  { state: 'claimed'; claim: JobClaim } | { state: 'finished'; job: Job } | { state: 'busy' } | { state: 'missing' };

/** 終わったときの状態の変化。 */
export type JobFinish = { status: 'completed'; result: unknown } | { status: 'failed'; failure: JobFailureCode };

/**
 * ジョブの状態の保持先のインターフェースです（#13、実装は Valkey、保持期間付き）。
 * 本人のジョブだけを取得できるよう、ユーザー ID とジョブ ID で引きます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface JobStore {
  /**
   * ジョブを登録します。
   *
   * @param job - 登録するジョブ
   */
  create(job: Job): Promise<void>;
  /**
   * ジョブを取得します。
   *
   * @param userId - ユーザー ID
   * @param jobId - ジョブ ID
   * @returns ジョブ。
   * 無ければ（期限切れ・ほかのユーザーのジョブを含む）null
   */
  get(userId: number, jobId: string): Promise<Job | null>;
  /**
   * 実行する権利を取り、処理中にします。
   * 権利には期限（leaseSeconds）を付けます（実行中に落ちても、期限の後に取り直せます）。
   * 期限は、ワーカーのタイムアウトより長く、キューの可視性タイムアウトより短くします。
   *
   * @param userId - ユーザー ID
   * @param jobId - ジョブ ID
   * @param leaseSeconds - 権利の期限（秒）
   * @returns 権利を取れたか、取れなかった理由
   */
  claim(userId: number, jobId: string, leaseSeconds: number): Promise<ClaimResult>;
  /**
   * 権利を持っているときだけ、完了・失敗にして権利を返します。
   * 権利を失っていたら（期限切れ）何もしません。
   *
   * @param claim - ジョブの実行する権利
   * @param change - 完了・失敗の内容
   * @returns 書き換えたら true、権利を失っていたら false
   */
  finish(claim: JobClaim, change: JobFinish): Promise<boolean>;
  /**
   * 権利を返します（再試行のとき、次の配信で取り直します）。
   *
   * @param claim - ジョブの実行する権利
   */
  release(claim: JobClaim): Promise<void>;
  /**
   * 受付のままのジョブを失敗にします（SQS に送れなかったとき）。
   * 送れたのに応答だけが失われ、ワーカーが実行中・実行済みのことがあるため、受付のまま・実行中でないときだけ書き換えます。
   *
   * @param job - ジョブ
   * @param failure - 失敗の理由
   * @returns 書き換えたら true
   */
  failQueued(job: Job, failure: JobFailureCode): Promise<boolean>;
}
