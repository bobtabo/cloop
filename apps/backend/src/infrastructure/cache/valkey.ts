import { Redis, type RedisOptions } from 'ioredis';

import type { Cache } from '../../support/cache/cache';
import type { UserCacheCleaner } from '../../support/cache/user-cache-cleaner';
import type { IdempotencyBeginResult, IdempotencyStore, StoredResponse } from '../../support/cache/idempotency-store';
import type { Logger } from '../../support/logging/logger';
import type { RateLimitStore } from '../../support/cache/rate-limit-store';
import { ExternalServiceError } from '../../domain/error';
import type { Config } from '../config';
import { serializeError } from '../logging/logger';
import { USER_KEY_PURPOSES } from './keys';

/**
 * Valkey のクライアントを作る（#23。Redis 互換のため ioredis を使う）。
 * 使えないときに処理を長く止めないよう、接続・コマンドのタイムアウトを短くし、未接続のコマンドは待たずに失敗させる。
 * 接続は最初のコマンドのときに張る（Lambda のコールドスタートで待たない）。
 */
export function createValkeyClient(config: Config['valkey'], overrides: RedisOptions = {}): Redis {
  return new Redis({
    host: config.host,
    port: config.port,
    db: config.db,
    lazyConnect: true,
    connectTimeout: 1000,
    commandTimeout: 1000,
    maxRetriesPerRequest: 1,
    // 切れたときの再接続は、間隔を空けて続ける（最大 2 秒）
    retryStrategy: (times) => Math.min(times * 200, 2000),
    ...overrides,
  });
}

/** Valkey のコマンドを動かし、失敗を ExternalServiceError（503）にする。 */
async function command<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw new ExternalServiceError('valkey', { cause: error });
  }
}

const assertTtl = (ttlSeconds: number) => {
  if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0) {
    // 保持期間のないキーは作らない（#23）
    throw new Error(`保持期間は 1 秒以上の整数にしてください: ${ttlSeconds}`);
  }
};

/** Valkey のキャッシュ（#23）。 */
export class ValkeyCache implements Cache, UserCacheCleaner {
  constructor(private readonly client: Redis) {}

  async get<T>(key: string): Promise<T | null> {
    const raw = await command(() => this.client.get(key));
    return raw === null ? null : (JSON.parse(raw) as T);
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    assertTtl(ttlSeconds);
    await command(() => this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds));
  }

  async replace(key: string, value: unknown, ttlSeconds: number): Promise<boolean> {
    assertTtl(ttlSeconds);
    return (await command(() => this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds, 'XX'))) === 'OK';
  }

  async delete(...keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    await command(() => this.client.unlink(...keys));
  }

  /** ユーザーに紐づくキーを、用途ごとにすべて削除する（SCAN で探し、UNLINK で消す）。消した数を返す。 */
  async deleteUserKeys(userId: number, purposes: readonly string[] = USER_KEY_PURPOSES): Promise<number> {
    let deleted = 0;
    for (const purpose of purposes) {
      let cursor = '0';
      do {
        const [next, keys] = await command(() =>
          this.client.scan(cursor, 'MATCH', `${purpose}:${userId}:*`, 'COUNT', 500),
        );
        cursor = next;
        if (keys.length > 0) {
          deleted += await command(() => this.client.unlink(...keys));
        }
      } while (cursor !== '0');
    }
    return deleted;
  }
}

/**
 * キャッシュなしで続けられる用途のキャッシュ（#23「キャッシュが使えなくても機能を止めない」）。
 * 使えないときは、読み込みは null（キャッシュなし）、書き込み・削除は何もしない。どちらも warn のログを出す。
 */
export function optionalCache(cache: Cache, logger: Logger): Cache {
  const warn = (operation: string, error: unknown) =>
    logger.warn('cache_unavailable', { operation, error: serializeError(error) });
  return {
    get: async <T>(key: string) => {
      try {
        return await cache.get<T>(key);
      } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        warn('get', error);
        return null;
      }
    },
    set: async (key, value, ttlSeconds) => {
      try {
        await cache.set(key, value, ttlSeconds);
      } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        warn('set', error);
      }
    },
    replace: async (key, value, ttlSeconds) => {
      try {
        return await cache.replace(key, value, ttlSeconds);
      } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        warn('replace', error);
        return false;
      }
    },
    delete: async (...keys) => {
      try {
        await cache.delete(...keys);
      } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        warn('delete', error);
      }
    },
  };
}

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

type IdempotencyValue = { state: 'processing' } | { state: 'completed'; response: StoredResponse };

/** 冪等キーの保持先（SET NX・保持期間付き。#33）。 */
export class ValkeyIdempotencyStore implements IdempotencyStore {
  constructor(private readonly client: Redis) {}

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

  async complete(key: string, response: StoredResponse, ttlSeconds: number): Promise<void> {
    assertTtl(ttlSeconds);
    const value: IdempotencyValue = { state: 'completed', response };
    await command(() => this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds));
  }

  async release(key: string): Promise<void> {
    await command(() => this.client.del(key));
  }
}
