/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Region } from '@cloop/shared';

import type { WeatherProvider } from '../../src/domain/weather/gateway/weather-provider';
import { WeatherForecastVo } from '../../src/domain/weather/valueobject/weather-forecast-vo';
import { WeatherObservationVo } from '../../src/domain/weather/valueobject/weather-observation-vo';
import type { ImageStorage, UploadPost } from '../../src/domain/image/gateway/image-storage';
import type { ImageUrlSigner } from '../../src/domain/image/gateway/image-url-signer';
import type { ClaimResult, JobClaim, JobFinish, JobStore } from '../../src/domain/job/gateway/job-store';
import type { JobQueue } from '../../src/domain/job/gateway/job-queue';
import {
  isFinished,
  type AccountCleanupMessage,
  type Job,
  type JobFailureCode,
  type JobMessage,
  type ApprovalInteractionMessage,
  type ApprovalMessageUpdateMessage,
  type ApprovalRequestMessage,
} from '../../src/domain/job';

/**
 * メモリーの画像の保存先クラスです（テスト用）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryImageStorage implements ImageStorage {
  readonly objects = new Map<string, { body: Uint8Array; contentType: string }>();
  readonly posts: { key: string; contentType: string; maxBytes: number; expiresInSeconds: number }[] = [];

  /**
   * {@inheritDoc ImageStorage.createUploadPost}
   */
  createUploadPost(
    key: string,
    options: { contentType: string; maxBytes: number; expiresInSeconds: number },
  ): Promise<UploadPost> {
    this.posts.push({ key, ...options });
    return Promise.resolve({
      url: 'https://s3.example.test/cloop-images',
      fields: { key, 'Content-Type': options.contentType, Policy: 'policy' },
      expiresAt: new Date('2026-12-26T00:05:00.000Z'),
    });
  }

  /**
   * {@inheritDoc ImageStorage.read}
   */
  read(key: string): Promise<Uint8Array | null> {
    return Promise.resolve(this.objects.get(key)?.body ?? null);
  }

  /**
   * {@inheritDoc ImageStorage.exists}
   */
  exists(key: string): Promise<boolean> {
    return Promise.resolve(this.objects.has(key));
  }

  /**
   * {@inheritDoc ImageStorage.write}
   */
  write(key: string, body: Uint8Array, contentType: string): Promise<void> {
    this.objects.set(key, { body, contentType });
    return Promise.resolve();
  }

  /**
   * {@inheritDoc ImageStorage.delete}
   */
  delete(keys: readonly string[]): Promise<void> {
    for (const key of keys) this.objects.delete(key);
    return Promise.resolve();
  }
  /**
   * {@inheritDoc ImageStorage.deletePrefix}
   */
  deletePrefix(prefix: string): Promise<number> {
    const keys = [...this.objects.keys()].filter((key) => key.startsWith(prefix));
    for (const key of keys) this.objects.delete(key);
    return Promise.resolve(keys.length);
  }
}

/** 署名の代わりに、キーを URL にする（テスト用）。 */
export const fakeUrlSigner: ImageUrlSigner = {
  sign: (key, expiresInSeconds) => Promise.resolve(`https://images.example.test/${key}?expires=${expiresInSeconds}`),
};

/**
 * メモリーのジョブの保持先クラスです（テスト用）。
 * 権利の期限は扱いません。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryJobStore implements JobStore {
  readonly jobs = new Map<string, Job>();
  readonly locks = new Map<string, string>();
  private tokens = 0;

  /**
   * ジョブのキーを作ります。
   *
   * @param userId - ユーザー ID
   * @param jobId - ジョブ ID
   * @returns キー
   */
  private key(userId: number, jobId: string) {
    return `${userId}:${jobId}`;
  }

  /**
   * {@inheritDoc JobStore.create}
   */
  create(job: Job): Promise<void> {
    this.jobs.set(this.key(job.userId, job.jobId), job);
    return Promise.resolve();
  }

  /**
   * {@inheritDoc JobStore.get}
   */
  get(userId: number, jobId: string): Promise<Job | null> {
    return Promise.resolve(this.jobs.get(this.key(userId, jobId)) ?? null);
  }

  /**
   * {@inheritDoc JobStore.claim}
   */
  claim(userId: number, jobId: string): Promise<ClaimResult> {
    const key = this.key(userId, jobId);
    const job = this.jobs.get(key);
    if (!job) return Promise.resolve({ state: 'missing' });
    if (isFinished(job)) return Promise.resolve({ state: 'finished', job });
    if (this.locks.has(key)) return Promise.resolve({ state: 'busy' });
    const token = `token-${(this.tokens += 1)}`;
    this.locks.set(key, token);
    const processing: Job = { ...job, status: 'processing' };
    this.jobs.set(key, processing);
    return Promise.resolve({ state: 'claimed', claim: { job: processing, token } });
  }

  /**
   * {@inheritDoc JobStore.finish}
   */
  finish(claim: JobClaim, change: JobFinish): Promise<boolean> {
    const key = this.key(claim.job.userId, claim.job.jobId);
    if (this.locks.get(key) !== claim.token) return Promise.resolve(false);
    this.jobs.set(key, { ...claim.job, ...change });
    this.locks.delete(key);
    return Promise.resolve(true);
  }

  /**
   * {@inheritDoc JobStore.release}
   */
  release(claim: JobClaim): Promise<void> {
    const key = this.key(claim.job.userId, claim.job.jobId);
    if (this.locks.get(key) === claim.token) this.locks.delete(key);
    return Promise.resolve();
  }

  /**
   * {@inheritDoc JobStore.failQueued}
   */
  failQueued(job: Job, failure: JobFailureCode): Promise<boolean> {
    const key = this.key(job.userId, job.jobId);
    const current = this.jobs.get(key);
    if (!current || current.status !== 'queued' || this.locks.has(key)) return Promise.resolve(false);
    this.jobs.set(key, { ...current, status: 'failed', failure });
    return Promise.resolve(true);
  }
}

/**
 * 送ったメッセージを集めるキュークラスです（テスト用）。
 * failWith を入れると、送るときにその例外を投げます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryJobQueue implements JobQueue {
  readonly messages: JobMessage[] = [];
  readonly cleanupMessages: AccountCleanupMessage[] = [];
  readonly approvalMessages: (ApprovalRequestMessage | ApprovalInteractionMessage | ApprovalMessageUpdateMessage)[] =
    [];
  readonly delays: { receiptHandle: string; seconds: number }[] = [];
  failWith: Error | null = null;

  /**
   * {@inheritDoc JobQueue.send}
   */
  send(message: JobMessage): Promise<void> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.messages.push(message);
    return Promise.resolve();
  }

  /**
   * {@inheritDoc JobQueue.sendAccountCleanup}
   */
  sendAccountCleanup(message: AccountCleanupMessage): Promise<void> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.cleanupMessages.push(message);
    return Promise.resolve();
  }

  /**
   * {@inheritDoc JobQueue.sendApprovalRequest}
   */
  sendApprovalRequest(message: ApprovalRequestMessage): Promise<void> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.approvalMessages.push(message);
    return Promise.resolve();
  }

  /**
   * {@inheritDoc JobQueue.sendApprovalInteraction}
   */
  sendApprovalInteraction(message: ApprovalInteractionMessage): Promise<void> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.approvalMessages.push(message);
    return Promise.resolve();
  }

  sendApprovalMessageUpdate(message: ApprovalMessageUpdateMessage): Promise<void> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.approvalMessages.push(message);
    return Promise.resolve();
  }

  /**
   * {@inheritDoc JobQueue.delay}
   */
  delay(receiptHandle: string, seconds: number): Promise<void> {
    this.delays.push({ receiptHandle, seconds });
    return Promise.resolve();
  }
}

/**
 * 決まった値を返す気象の取得のクラスです（テスト用）。
 * failure を入れると、その例外を投げます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class FakeWeatherProvider implements WeatherProvider {
  readonly calls: { kind: 'forecast' | 'observe'; region: Region; date: DateString }[] = [];
  failure: Error | null = null;

  /**
   * {@inheritDoc WeatherProvider.forecast}
   */
  forecast(region: Region, date: DateString): Promise<WeatherForecastVo> {
    this.calls.push({ kind: 'forecast', region, date });
    if (this.failure) return Promise.reject(this.failure);
    return Promise.resolve(
      new WeatherForecastVo({
        region,
        date,
        weatherCondition: 'sunny',
        highCelsius: 12.5,
        lowCelsius: 3.1,
        precipitationProbability: 10,
        humidityPercent: 55,
        windSpeedMps: 2.4,
      }),
    );
  }

  /**
   * {@inheritDoc WeatherProvider.observe}
   */
  observe(region: Region, date: DateString): Promise<WeatherObservationVo> {
    this.calls.push({ kind: 'observe', region, date });
    if (this.failure) return Promise.reject(this.failure);
    return Promise.resolve(
      new WeatherObservationVo({
        weatherCondition: 'rainy',
        highCelsius: 10,
        lowCelsius: 4,
        precipitationMm: 8.5,
        humidityPercent: 80,
        windSpeedMps: 3,
        observedAt: new Date('2026-12-26T00:00:00Z'),
      }),
    );
  }
}

// 公開の場所の画像の URL（署名なし）の偽物
export const fakePublicImageUrls = {
  url: (key: string) => Promise.resolve(`https://cdn.example.test/${key}`),
};
