import type {
  IdempotencyBeginResult,
  IdempotencyStore,
  StoredResponse,
} from '../../application/port/idempotency-store';
import type { RateLimitStore } from '../../application/port/rate-limit-store';

type Entry<T> = { value: T; expiresAt: number };

/**
 * メモリに持つ回数制限・冪等キーの保持先（テスト用・Valkey のない環境用）。
 * Lambda では実行環境ごとに別のメモリになるため、本番では Valkey の実装（#129）を使う。
 */
export class MemoryStore implements RateLimitStore, IdempotencyStore {
  private readonly counters = new Map<string, Entry<number>>();
  private readonly idempotency = new Map<string, Entry<{ state: 'processing' } | StoredResponse>>();

  constructor(private readonly now: () => number = Date.now) {}

  private alive<T>(map: Map<string, Entry<T>>, key: string): Entry<T> | undefined {
    const entry = map.get(key);
    if (entry && entry.expiresAt <= this.now()) {
      map.delete(key);
      return undefined;
    }
    return entry;
  }

  hit(key: string, windowSeconds: number): Promise<number> {
    const entry = this.alive(this.counters, key);
    if (entry) {
      entry.value += 1;
      return Promise.resolve(entry.value);
    }
    this.counters.set(key, { value: 1, expiresAt: this.now() + windowSeconds * 1000 });
    return Promise.resolve(1);
  }

  begin(key: string, lockSeconds: number): Promise<IdempotencyBeginResult> {
    const entry = this.alive(this.idempotency, key);
    if (!entry) {
      this.idempotency.set(key, { value: { state: 'processing' }, expiresAt: this.now() + lockSeconds * 1000 });
      return Promise.resolve({ state: 'started' });
    }
    if ('state' in entry.value) {
      return Promise.resolve({ state: 'processing' });
    }
    return Promise.resolve({ state: 'completed', response: entry.value });
  }

  complete(key: string, response: StoredResponse, ttlSeconds: number): Promise<void> {
    this.idempotency.set(key, { value: response, expiresAt: this.now() + ttlSeconds * 1000 });
    return Promise.resolve();
  }

  release(key: string): Promise<void> {
    this.idempotency.delete(key);
    return Promise.resolve();
  }
}
