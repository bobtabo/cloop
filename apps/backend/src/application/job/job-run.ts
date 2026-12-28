/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ExternalServiceError } from '../../errors/external-service-error';
import { type Job, JOB_FAILURE_CODES, type JobType } from '../../domain/job';
import type { JobFinish, JobStore } from '../../domain/job/gateway/job-store';
import type { Logger } from '../../support/logging/logger';
import type { JobRunDto } from './dto/job-run-dto';

/**
 * ジョブの種類ごとの処理。
 * 結果を返す（ジョブの状態に保持する）。
 */
export type JobHandler = (job: Job) => Promise<unknown>;
export type JobHandlers = Partial<Record<JobType, JobHandler>>;

/** メッセージの扱い（done: キューから消す、retry: 間を空けて再配信させる）。 */
export type JobOutcome = { action: 'done' } | { action: 'retry'; delaySeconds: number };

export type JobWorkerOptions = {
  /** デッドレターキューに移すまでの受信回数（SQS の maxReceiveCount と合わせる）。 */
  maxReceiveCount: number;
  /**
   * 実行する権利の期限（秒）。
   * ワーカーの Lambda のタイムアウトより長く、キューの可視性タイムアウトより短くする
   * （実行中に落ちたら、期限の後の再配信で取り直せるように）。
   */
  leaseSeconds?: number;
  /**
   * 再試行の間隔（秒）。
   * 回数ごとに延ばす。
   */
  retryDelaySeconds?: (receiveCount: number) => number;
};

/**
 * 一時的な失敗（外部 API のタイムアウト・レート制限など、SQS の再配信で再試行する、#13）かを判定します。
 *
 * @param error - エラー
 * @returns 一時的な失敗なら true
 */
const isTransient = (error: unknown): boolean => error instanceof ExternalServiceError;

/** ワーカーのタイムアウト（ローカルは 120 秒）より長く、可視性タイムアウト（その 6 倍）より短い。 */
const DEFAULT_LEASE_SECONDS = 300;

/**
 * 再試行までの待ち時間（受信回数ごとに延ばす）を求めます。
 *
 * @param receiveCount - メッセージの受信回数
 * @returns 待ち時間（秒）
 */
const defaultRetryDelay = (receiveCount: number) => Math.min(10 * 2 ** (receiveCount - 1), 300);

/**
 * ジョブを実行する UseCase クラスです（#13）。
 * - SQS は同じメッセージを複数回届けることがあるため、終わったジョブ・ほかで実行中のジョブは実行しません（実行する権利を取ります）
 * - 一時的な失敗は、回数の上限まで再試行します。
 *   上限に達したら、ジョブを失敗にしてデッドレターキューに移します
 * - それ以外の失敗（受け付けられない画像など）は、再試行しても変わらないため、すぐにジョブを失敗にします
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class JobRun {
  private readonly retryDelay: (receiveCount: number) => number;
  private readonly leaseSeconds: number;

  /**
   * コンストラクタです。
   *
   * @param deps - ジョブの状態の保持先・種類ごとの処理・ロガー
   * @param options - 権利の期限・再試行の回数の上限・待ち時間
   */
  constructor(
    private readonly deps: { store: JobStore; handlers: JobHandlers; logger: Logger },
    private readonly options: JobWorkerOptions,
  ) {
    this.retryDelay = options.retryDelaySeconds ?? defaultRetryDelay;
    this.leaseSeconds = options.leaseSeconds ?? DEFAULT_LEASE_SECONDS;
  }

  /**
   * ジョブを実行します。
   *
   * @param dto - 入力の DTO
   * @returns 処理の結果（完了・再試行・デッドレターキューへの移動）
   */
  async execute(dto: JobRunDto): Promise<JobOutcome> {
    const { deps } = this;
    const { logger } = deps;
    const { message, receiveCount } = dto;
    const leaseSeconds = this.leaseSeconds;
    const claimed = await deps.store.claim(message.userId, message.jobId, leaseSeconds);
    if (claimed.state === 'missing') {
      // 保持期間が過ぎた（問い合わせても 404 になる）ジョブは実行しない
      logger.warn('job_not_found', { job_type: message.type });
      return { action: 'done' };
    }
    if (claimed.state === 'finished') {
      logger.info('job_already_finished', { job_status: claimed.job.status });
      return { action: 'done' };
    }
    if (claimed.state === 'busy') {
      // ほかのワーカーが実行している（重複配信）か、実行中に落ちたワーカーの権利が残っている
      // メッセージは消さず、権利の期限の後にもう一度確かめる（終わっていれば消し、落ちていれば取り直して実行する）
      logger.info('job_already_running', { job_type: message.type, receive_count: receiveCount });
      return { action: 'retry', delaySeconds: leaseSeconds };
    }

    const { claim } = claimed;
    const { job } = claim;
    const finish = async (change: JobFinish) => {
      if (!(await deps.store.finish(claim, change))) {
        // 権利の期限が切れた（ほかのワーカーが取り直した）、そちらの結果を上書きしない
        logger.warn('job_lease_lost', { job_type: job.type, job_status: change.status });
      }
    };
    const handler = deps.handlers[job.type];
    if (!handler) {
      logger.error('job_handler_not_found', { job_type: job.type });
      await finish({ status: 'failed', failure: JOB_FAILURE_CODES[job.type] });
      return { action: 'done' };
    }

    const started = Date.now();
    logger.info('job_started', { job_type: job.type, receive_count: receiveCount });
    try {
      const result = await handler(job);
      await finish({ status: 'completed', result });
      logger.info('job_completed', { job_type: job.type, duration_ms: Date.now() - started });
      return { action: 'done' };
    } catch (error) {
      const fields = { job_type: job.type, receive_count: receiveCount, duration_ms: Date.now() - started, error };
      if (isTransient(error) && receiveCount < this.options.maxReceiveCount) {
        logger.warn('job_retry', fields);
        await deps.store.release(claim);
        return { action: 'retry', delaySeconds: this.retryDelay(receiveCount) };
      }
      await finish({ status: 'failed', failure: JOB_FAILURE_CODES[job.type] });
      if (isTransient(error)) {
        // 再試行の上限に達した、メッセージはデッドレターキューに移す（監視で検知する、#50）
        logger.error('job_failed', { ...fields, dead_letter: true });
        return { action: 'retry', delaySeconds: 0 };
      }
      logger.error('job_failed', fields);
      return { action: 'done' };
    }
  }
}
