import type { Redis } from 'ioredis';

import type { JobStore } from '../../application/port/job';
import { ExternalServiceError } from '../../domain/error';
import type { Job, JobFailureCode } from '../../domain/job';
import { userKey } from './keys';

/** ジョブの状態の保持期間（#13・#23。画像解析の結果は登録の確定前の一時データで、失われても再実行で戻せる）。 */
export const JOB_TTL_SECONDS = 24 * 60 * 60;

/** ジョブの状態の保持先（Valkey。キーは job:{ユーザー ID}:{ジョブ ID}）。 */
export class ValkeyJobStore implements JobStore {
  constructor(
    private readonly client: Redis,
    private readonly now: () => Date = () => new Date(),
    private readonly ttlSeconds = JOB_TTL_SECONDS,
  ) {}

  private key(userId: number, jobId: string) {
    return userKey('job', userId, jobId);
  }

  private async save(job: Job, mode: 'create' | 'update'): Promise<void> {
    const key = this.key(job.userId, job.jobId);
    try {
      if (mode === 'create') {
        const result = await this.client.set(key, JSON.stringify(job), 'EX', this.ttlSeconds, 'NX');
        if (result !== 'OK') throw new Error(`ジョブ ID が重複しました: ${job.jobId}`);
      } else {
        // 保持期間は登録したときから数える（KEEPTTL）。期限が切れていたら作り直さない（XX）
        await this.client.set(key, JSON.stringify(job), 'KEEPTTL', 'XX');
      }
    } catch (error) {
      throw new ExternalServiceError('valkey', { cause: error });
    }
  }

  async create(job: Job): Promise<void> {
    await this.save(job, 'create');
  }

  async get(userId: number, jobId: string): Promise<Job | null> {
    let raw: string | null;
    try {
      raw = await this.client.get(this.key(userId, jobId));
    } catch (error) {
      throw new ExternalServiceError('valkey', { cause: error });
    }
    return raw === null ? null : (JSON.parse(raw) as Job);
  }

  private async update(job: Job, changes: Partial<Job>): Promise<Job> {
    const updated: Job = { ...job, ...changes, updatedAt: this.now().toISOString() };
    await this.save(updated, 'update');
    return updated;
  }

  markProcessing(job: Job): Promise<Job> {
    return this.update(job, { status: 'processing' });
  }

  complete(job: Job, result: unknown): Promise<Job> {
    return this.update(job, { status: 'completed', result });
  }

  fail(job: Job, failure: JobFailureCode): Promise<Job> {
    return this.update(job, { status: 'failed', failure });
  }
}
