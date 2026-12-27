/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Redis } from 'ioredis';
import type { RateLimitStore } from '../../support/cache/rate-limit-store';
import { ExternalServiceError } from '../../support/errors/external-service-error';
import { command, assertTtl } from './valkey-command';

/**
 * 回数制限の数え先クラスです（INCR と、最初の 1 回だけの EXPIRE。#29）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ValkeyRateLimitStore implements RateLimitStore {
  /**
   * コンストラクタです。
   *
   * @param client - Valkey のクライアント
   */
  constructor(private readonly client: Redis) {}

  /**
   * {@inheritDoc RateLimitStore.hit}
   */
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
