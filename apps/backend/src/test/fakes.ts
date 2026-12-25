import type { ImageStorage, ImageUrlSigner, UploadPost } from '../application/port/image-storage';
import type { JobQueue, JobStore } from '../application/port/job';
import type { Job, JobFailureCode, JobMessage } from '../domain/job';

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
}

/** 署名の代わりに、キーを URL にする（テスト用）。 */
export const fakeUrlSigner: ImageUrlSigner = {
  sign: (key, expiresInSeconds) => Promise.resolve(`https://images.example.test/${key}?expires=${expiresInSeconds}`),
};

/** メモリーのジョブの保持先（テスト用）。 */
export class MemoryJobStore implements JobStore {
  readonly jobs = new Map<string, Job>();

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

  private update(job: Job, changes: Partial<Job>): Promise<Job> {
    const updated = { ...job, ...changes };
    this.jobs.set(this.key(job.userId, job.jobId), updated);
    return Promise.resolve(updated);
  }

  markProcessing(job: Job) {
    return this.update(job, { status: 'processing' });
  }

  complete(job: Job, result: unknown) {
    return this.update(job, { status: 'completed', result });
  }

  fail(job: Job, failure: JobFailureCode) {
    return this.update(job, { status: 'failed', failure });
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
