import type { Redis } from 'ioredis';
import type { RateLimitStore } from '../../support/cache/rate-limit-store';
import { ExternalServiceError } from '../../domain/error';
import { command, assertTtl } from './valkey-command';

/** 回数制限の数え先（INCR と、最初の 1 回だけの EXPIRE。#29）。 */
export class ValkeyRateLimitStore implements RateLimitStore {
  constructor(private readonly client: Redis) {}

  async hit(key: string, windowSeconds: number): Promise<number> {
    assertTtl(windowSeconds);
    const results = await command(() => this.client.multi().incr(key).expire(key, windowSeconds, 'NX').exec());
    const [incr] = results ?? [];
    if (!incr || incr[0]) {
      throw new ExternalServiceError('valkey', { cause: incr?.[0] ?? new Error('MULTI が中断されました') });
    }
    return Number(incr[1]);
  }
}
