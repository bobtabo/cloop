import type { DateString, Region } from '@cloop/shared';

import type { Cache } from '../application/port/cache';
import type { ImageStorage, ImageUrlSigner, UploadPost } from '../application/port/image-storage';
import type { ClaimResult, JobClaim, JobFinish, JobQueue, JobStore } from '../application/port/job';
import type { WeatherProvider } from '../application/port/weather';
import { isFinished, type Job, type JobFailureCode, type JobMessage } from '../domain/job';
import type { WeatherForecast, WeatherObservation } from '../domain/weather';

/** メモリーの画像の保存先（テスト用）。 */
export class MemoryImageStorage implements ImageStorage {
  readonly objects = new Map<string, { body: Uint8Array; contentType: string }>();
  readonly posts: { key: string; contentType: string; maxBytes: number; expiresInSeconds: number }[] = [];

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

  read(key: string): Promise<Uint8Array | null> {
    return Promise.resolve(this.objects.get(key)?.body ?? null);
  }

  write(key: string, body: Uint8Array, contentType: string): Promise<void> {
    this.objects.set(key, { body, contentType });
    return Promise.resolve();
  }

  delete(keys: readonly string[]): Promise<void> {
    for (const key of keys) this.objects.delete(key);
    return Promise.resolve();
  }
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

/** メモリーのジョブの保持先（テスト用）。権利の期限は扱わない。 */
export class MemoryJobStore implements JobStore {
  readonly jobs = new Map<string, Job>();
  readonly locks = new Map<string, string>();
  private tokens = 0;

  private key(userId: number, jobId: string) {
    return `${userId}:${jobId}`;
  }

  create(job: Job): Promise<void> {
    this.jobs.set(this.key(job.userId, job.jobId), job);
    return Promise.resolve();
  }

  get(userId: number, jobId: string): Promise<Job | null> {
    return Promise.resolve(this.jobs.get(this.key(userId, jobId)) ?? null);
  }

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

  finish(claim: JobClaim, change: JobFinish): Promise<boolean> {
    const key = this.key(claim.job.userId, claim.job.jobId);
    if (this.locks.get(key) !== claim.token) return Promise.resolve(false);
    this.jobs.set(key, { ...claim.job, ...change });
    this.locks.delete(key);
    return Promise.resolve(true);
  }

  release(claim: JobClaim): Promise<void> {
    const key = this.key(claim.job.userId, claim.job.jobId);
    if (this.locks.get(key) === claim.token) this.locks.delete(key);
    return Promise.resolve();
  }

  failQueued(job: Job, failure: JobFailureCode): Promise<boolean> {
    const key = this.key(job.userId, job.jobId);
    const current = this.jobs.get(key);
    if (!current || current.status !== 'queued' || this.locks.has(key)) return Promise.resolve(false);
    this.jobs.set(key, { ...current, status: 'failed', failure });
    return Promise.resolve(true);
  }
}

/** 送ったメッセージを集めるキュー（テスト用）。 */
export class MemoryJobQueue implements JobQueue {
  readonly messages: JobMessage[] = [];
  failWith: Error | null = null;

  send(message: JobMessage): Promise<void> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.messages.push(message);
    return Promise.resolve();
  }
}

/** メモリーのキャッシュ（保持期間は記録だけする）。 */
export class MemoryCache implements Cache {
  readonly entries = new Map<string, { value: string; ttlSeconds: number }>();

  get<T>(key: string): Promise<T | null> {
    const entry = this.entries.get(key);
    return Promise.resolve(entry ? (JSON.parse(entry.value) as T) : null);
  }

  set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    this.entries.set(key, { value: JSON.stringify(value), ttlSeconds });
    return Promise.resolve();
  }

  delete(...keys: string[]): Promise<void> {
    for (const key of keys) this.entries.delete(key);
    return Promise.resolve();
  }
}

/** 決まった値を返す気象の取得。failure を入れると、その例外を投げる。 */
export class FakeWeatherProvider implements WeatherProvider {
  readonly calls: { kind: 'forecast' | 'observe'; region: Region; date: DateString }[] = [];
  failure: Error | null = null;

  forecast(region: Region, date: DateString): Promise<WeatherForecast> {
    this.calls.push({ kind: 'forecast', region, date });
    if (this.failure) return Promise.reject(this.failure);
    return Promise.resolve({
      region,
      date,
      weatherCondition: 'sunny',
      highCelsius: 12.5,
      lowCelsius: 3.1,
      precipitationProbability: 10,
      humidityPercent: 55,
      windSpeedMps: 2.4,
    });
  }

  observe(region: Region, date: DateString): Promise<WeatherObservation> {
    this.calls.push({ kind: 'observe', region, date });
    if (this.failure) return Promise.reject(this.failure);
    return Promise.resolve({
      weatherCondition: 'rainy',
      highCelsius: 10,
      lowCelsius: 4,
      precipitationMm: 8.5,
      humidityPercent: 80,
      windSpeedMps: 3,
      observedAt: new Date('2026-12-26T00:00:00Z'),
    });
  }
}
