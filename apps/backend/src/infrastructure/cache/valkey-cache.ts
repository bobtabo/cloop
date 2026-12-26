import type { Redis } from 'ioredis';
import type { Cache } from '../../support/cache/cache';
import type { UserCacheCleaner } from '../../support/cache/user-cache-cleaner';
import { USER_KEY_PURPOSES } from './keys';
import { command, assertTtl } from './valkey-command';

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
