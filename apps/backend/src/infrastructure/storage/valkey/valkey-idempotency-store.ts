/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Redis } from 'ioredis';
import type {
  IdempotencyBeginResult,
  IdempotencyStore,
  StoredResponse,
} from '../../../support/cache/idempotency-store';
import { command, assertTtl } from './valkey-command';

type IdempotencyValue = { state: 'processing' } | { state: 'completed'; response: StoredResponse };

/**
 * 冪等キーの保持先クラスです（SET NX・保持期間付き。#33）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ValkeyIdempotencyStore implements IdempotencyStore {
  /**
   * コンストラクタです。
   *
   * @param client - Valkey のクライアント
   */
  constructor(private readonly client: Redis) {}

  /**
   * {@inheritDoc IdempotencyStore.begin}
   */
  async begin(key: string, lockSeconds: number): Promise<IdempotencyBeginResult> {
    assertTtl(lockSeconds);
    const processing: IdempotencyValue = { state: 'processing' };
    const set = await command(() => this.client.set(key, JSON.stringify(processing), 'EX', lockSeconds, 'NX'));
    if (set === 'OK') {
      return { state: 'started' };
    }
    const raw = await command(() => this.client.get(key));
    if (raw === null) {
      // 確かめる間に期限が切れたときは、もう一度だけ取りにいく
      const retried = await command(() => this.client.set(key, JSON.stringify(processing), 'EX', lockSeconds, 'NX'));
      return retried === 'OK' ? { state: 'started' } : { state: 'processing' };
    }
    const value = JSON.parse(raw) as IdempotencyValue;
    return value.state === 'completed' ? { state: 'completed', response: value.response } : { state: 'processing' };
  }

  /**
   * {@inheritDoc IdempotencyStore.complete}
   */
  async complete(key: string, response: StoredResponse, ttlSeconds: number): Promise<void> {
    assertTtl(ttlSeconds);
    const value: IdempotencyValue = { state: 'completed', response };
    await command(() => this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds));
  }

  /**
   * {@inheritDoc IdempotencyStore.release}
   */
  async release(key: string): Promise<void> {
    await command(() => this.client.del(key));
  }
}
