/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { NotFoundError } from '../../errors/not-found-error';
import type { ImageUrlSigner } from '../../domain/image/gateway/image-url-signer';
import type { ItemAnalysisResult } from '../../domain/item-analysis';
import { type Job, JOB_FAILURE_CODES, type JobMessage, type JobType } from '../../domain/job';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { JobStore } from '../../domain/job/gateway/job-store';
import { JobDetailVo } from '../../domain/job/valueobject/job-detail-vo';
import { type SuggestionSet, toSuggestionSetDetail } from '../../domain/suggestion';
import type { Logger } from '../../support/logging/logger';

const JOB_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * 確認画面で表示する画像の署名付き URL の有効期限（秒）。
 * 結果を受け取ってすぐに表示する前提で短くする（#24）。
 */
export const ANALYSIS_IMAGE_URL_EXPIRES_SECONDS = 60 * 60;

export type JobServiceDeps = {
  store: JobStore;
  queue: JobQueue;
  imageUrlSigner: ImageUrlSigner;
  createId: () => string;
  now: () => Date;
  logger: Logger;
};

/**
 * 画像解析の結果の形かを判定します。
 *
 * @param value - 値
 * @returns 画像解析の結果なら true
 */
const isItemAnalysisResult = (value: unknown): value is ItemAnalysisResult =>
  typeof value === 'object' && value !== null && Array.isArray((value as ItemAnalysisResult).detectedItems);

/**
 * 提案結果の形かを判定します。
 *
 * @param value - 値
 * @returns 提案結果なら true
 */
const isSuggestionSet = (value: unknown): value is SuggestionSet =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as SuggestionSet).initial === 'object' &&
  typeof (value as SuggestionSet).latest === 'object';

/**
 * 非同期ジョブのユースケースに共通の処理をまとめる Service クラスです（#13）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class JobService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: JobServiceDeps) {}

  /**
   * ジョブを登録して SQS に送ります。
   * すぐにジョブを返し、結果は GET /jobs/{job_id} で問い合わせてもらいます。
   *
   * @param input - ユーザー ID・ジョブの種類・入力・リクエスト ID
   * @returns 登録したジョブ
   * @throws ExternalServiceError SQS に送れなかったとき（ジョブは失敗にする）
   */
  async enqueue(input: { userId: number; type: JobType; payload: unknown; requestId?: string }): Promise<Job> {
    const deps = this.deps;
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

  /**
   * 本人のジョブを取得します。
   *
   * @param userId - ユーザー ID
   * @param jobId - ジョブ ID
   * @returns ジョブ
   * @throws NotFoundError ほかのユーザーのジョブ・保持期間の過ぎたジョブ・形の違う ID のとき
   */
  async findJob(userId: number, jobId: string): Promise<Job> {
    if (!JOB_ID.test(jobId)) {
      throw new NotFoundError();
    }
    const job = await this.deps.store.get(userId, jobId);
    if (!job) {
      throw new NotFoundError();
    }
    return job;
  }

  /**
   * ジョブの状態・結果にします。
   * 結果は完了したときだけ、理由は失敗したときだけ持ちます。
   * 画像解析・提案の結果の表示用の URL は有効期限があるため、結果には保持せず、問い合わせのたびに署名します。
   *
   * @param job - ジョブ
   * @returns ジョブの状態・結果
   */
  async toDetailVo(job: Job): Promise<JobDetailVo> {
    const completed = job.status === 'completed';
    return new JobDetailVo({
      ...job,
      result: completed ? await this.resultDetail(job) : undefined,
      failure: job.status === 'failed' ? (job.failure ?? null) : undefined,
    });
  }

  /**
   * 完了したジョブの結果に、画像の署名付き URL を付けます。
   *
   * @param job - 完了したジョブ
   * @returns 応答に載せる結果
   */
  private async resultDetail(job: Job): Promise<unknown> {
    const sign = (key: string) => this.deps.imageUrlSigner.sign(key, ANALYSIS_IMAGE_URL_EXPIRES_SECONDS);
    if (job.type === 'item_analysis' && isItemAnalysisResult(job.result)) {
      return {
        detectedItems: await Promise.all(
          job.result.detectedItems.map(async (item) => ({
            ...item,
            imageUrls: await Promise.all(item.imageKeys.map(sign)),
          })),
        ),
      };
    }
    if (job.type !== 'item_analysis' && isSuggestionSet(job.result)) {
      return toSuggestionSetDetail(job.result, sign);
    }
    return job.result;
  }
}
