/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Redis } from 'ioredis';
import type { Cache } from '../../../support/cache/cache';
import type { UserCacheCleaner } from '../../../support/cache/user-cache-cleaner';
import { USER_KEY_PURPOSES } from '../../../support/cache/keys';
import { command, assertTtl } from './valkey-command';

/** いまの値が読んだときの値と同じときだけ置き換える。 */
const COMPARE_AND_REPLACE_SCRIPT = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
return 1
`;

/**
 * Valkey のキャッシュクラスです（#23）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ValkeyCache implements Cache, UserCacheCleaner {
  /**
   * コンストラクタです。
   *
   * @param client - Valkey のクライアント
   */
  constructor(private readonly client: Redis) {}

  /**
   * {@inheritDoc Cache.get}
   */
  async get<T>(key: string): Promise<T | null> {
    const raw = await command(() => this.client.get(key));
    return raw === null ? null : (JSON.parse(raw) as T);
  }

  /**
   * {@inheritDoc Cache.set}
   */
  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    assertTtl(ttlSeconds);
    await command(() => this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds));
  }

  /**
   * {@inheritDoc Cache.replace}
   */
  async replace(key: string, value: unknown, ttlSeconds: number): Promise<boolean> {
    assertTtl(ttlSeconds);
    return (await command(() => this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds, 'XX'))) === 'OK';
  }

  /**
   * {@inheritDoc Cache.compareAndReplace}
   */
  async compareAndReplace(key: string, expected: unknown, value: unknown, ttlSeconds: number): Promise<boolean> {
    assertTtl(ttlSeconds);
    const replaced = await command(() =>
      this.client.eval(COMPARE_AND_REPLACE_SCRIPT, 1, key, JSON.stringify(expected), JSON.stringify(value), ttlSeconds),
    );
    return replaced === 1;
  }

  /**
   * {@inheritDoc Cache.delete}
   */
  async delete(...keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    await command(() => this.client.unlink(...keys));
  }

  /**
   * {@inheritDoc UserCacheCleaner.deleteUserKeys}
   */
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
