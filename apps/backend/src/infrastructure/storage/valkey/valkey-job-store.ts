/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { randomUUID } from 'node:crypto';

import type { Redis } from 'ioredis';

import type { ClaimResult, JobClaim, JobFinish, JobStore } from '../../../domain/job/gateway/job-store';
import { ExternalServiceError } from '../../../errors/external-service-error';
import { isFinished, type Job, type JobFailureCode } from '../../../domain/job';
import { userKey } from '../../../support/cache/keys';

/** ジョブの状態の保持期間（#13・#23、画像解析の結果は登録の確定前の一時データで、失われても再実行で戻せる）。 */
export const JOB_TTL_SECONDS = 24 * 60 * 60;

/** 権利を持っているときだけ、ジョブを書き換えて権利を返す（KEYS: ジョブ・権利、ARGV: 権利の値・ジョブの JSON）。 */
const FINISH_SCRIPT = `
if redis.call('GET', KEYS[2]) ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'KEEPTTL', 'XX')
redis.call('DEL', KEYS[2])
return 1
`;

/** 権利を持っているときだけ、権利を返す。 */
const RELEASE_SCRIPT = `
if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end
return 0
`;

/**
 * Valkey の例外を、外部サービスのエラーにします。
 *
 * @param error - エラー
 * @returns 外部サービスのエラー
 */
const valkeyError = (error: unknown) => new ExternalServiceError('valkey', { cause: error });

/**
 * ジョブの状態の保持先クラスです（Valkey）。
 * キーは job:{ユーザー ID}:{ジョブ ID}、実行する権利は job:{ユーザー ID}:{ジョブ ID}:lock です（どちらも退会時に消えます）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ValkeyJobStore implements JobStore {
  /**
   * コンストラクタです。
   *
   * @param client - Valkey のクライアント
   * @param now - 現在の日時
   * @param ttlSeconds - ジョブの保持期間（秒）
   * @param createToken - 権利のトークンを作る関数
   */
  constructor(
    private readonly client: Redis,
    private readonly now: () => Date = () => new Date(),
    private readonly ttlSeconds = JOB_TTL_SECONDS,
    private readonly createToken: () => string = randomUUID,
  ) {}

  /**
   * ジョブと実行する権利のキーを作ります。
   *
   * @param userId - ユーザー ID
   * @param jobId - ジョブ ID
   * @returns ジョブのキーと権利のキー
   */
  private keys(userId: number, jobId: string) {
    const job = userKey('job', userId, jobId);
    return { job, lock: `${job}:lock` };
  }

  /**
   * {@inheritDoc JobStore.create}
   */
  async create(job: Job): Promise<void> {
    let result: string | null;
    try {
      result = await this.client.set(
        this.keys(job.userId, job.jobId).job,
        JSON.stringify(job),
        'EX',
        this.ttlSeconds,
        'NX',
      );
    } catch (error) {
      throw valkeyError(error);
    }
    if (result !== 'OK') throw new Error(`ジョブ ID が重複しました: ${job.jobId}`);
  }

  /**
   * {@inheritDoc JobStore.get}
   */
  async get(userId: number, jobId: string): Promise<Job | null> {
    let raw: string | null;
    try {
      raw = await this.client.get(this.keys(userId, jobId).job);
    } catch (error) {
      throw valkeyError(error);
    }
    return raw === null ? null : (JSON.parse(raw) as Job);
  }

  /**
   * {@inheritDoc JobStore.claim}
   */
  async claim(userId: number, jobId: string, leaseSeconds: number): Promise<ClaimResult> {
    const keys = this.keys(userId, jobId);
    const token = this.createToken();
    try {
      if ((await this.client.set(keys.lock, token, 'EX', leaseSeconds, 'NX')) !== 'OK') {
        return { state: 'busy' };
      }
      const job = await this.get(userId, jobId);
      if (!job || isFinished(job)) {
        await this.client.eval(RELEASE_SCRIPT, 1, keys.lock, token);
        return job ? { state: 'finished', job } : { state: 'missing' };
      }
      // 権利を持っている間は、ほかのワーカーはジョブを書き換えない
      const processing: Job = { ...job, status: 'processing', updatedAt: this.now().toISOString() };
      await this.client.set(keys.job, JSON.stringify(processing), 'KEEPTTL', 'XX');
      return { state: 'claimed', claim: { job: processing, token } };
    } catch (error) {
      throw error instanceof ExternalServiceError ? error : valkeyError(error);
    }
  }

  /**
   * {@inheritDoc JobStore.finish}
   */
  async finish(claim: JobClaim, change: JobFinish): Promise<boolean> {
    const keys = this.keys(claim.job.userId, claim.job.jobId);
    const finished: Job = { ...claim.job, ...change, updatedAt: this.now().toISOString() };
    try {
      return (
        (await this.client.eval(FINISH_SCRIPT, 2, keys.job, keys.lock, claim.token, JSON.stringify(finished))) === 1
      );
    } catch (error) {
      throw valkeyError(error);
    }
  }

  /**
   * {@inheritDoc JobStore.release}
   */
  async release(claim: JobClaim): Promise<void> {
    try {
      await this.client.eval(RELEASE_SCRIPT, 1, this.keys(claim.job.userId, claim.job.jobId).lock, claim.token);
    } catch (error) {
      throw valkeyError(error);
    }
  }

  /**
   * {@inheritDoc JobStore.failQueued}
   */
  async failQueued(job: Job, failure: JobFailureCode): Promise<boolean> {
    // ワーカーと同じ権利を取ってから確かめる（取っている間は、ワーカーは書き換えない）
    const claimed = await this.claimIf(job.userId, job.jobId, 30, (current) => current.status === 'queued');
    if (!claimed) return false;
    return this.finish(claimed, { status: 'failed', failure });
  }

  /**
   * 権利を取り、条件に合わなければ返します。
   *
   * @param userId - ユーザー ID
   * @param jobId - ジョブ ID
   * @param leaseSeconds - 権利の期限（秒）
   * @param condition - ジョブの条件
   * @returns 取った権利。
   * 取れなかったら null
   */
  private async claimIf(
    userId: number,
    jobId: string,
    leaseSeconds: number,
    condition: (job: Job) => boolean,
  ): Promise<JobClaim | null> {
    const keys = this.keys(userId, jobId);
    const token = this.createToken();
    try {
      if ((await this.client.set(keys.lock, token, 'EX', leaseSeconds, 'NX')) !== 'OK') return null;
      const job = await this.get(userId, jobId);
      if (job && condition(job)) return { job, token };
      await this.client.eval(RELEASE_SCRIPT, 1, keys.lock, token);
      return null;
    } catch (error) {
      throw error instanceof ExternalServiceError ? error : valkeyError(error);
    }
  }
}
