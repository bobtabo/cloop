import { createHash } from 'node:crypto';

import { ExternalServiceError } from '../../domain/error';
import type { RateLimitStore } from '../../support/cache/rate-limit-store';
import type { Logger } from '../../support/logging/logger';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 間隔を空けるときに待つ時間（ミリ秒）。1 秒に 1 回の制限に合わせる。 */
const WAIT_MS = 1_000;

/**
 * アプリ ID ごとの呼び出しの間隔の管理（#35。楽天市場・Yahoo!ショッピングは、アプリ ID ごとに 1 秒に 1 回程度）。
 * 1 秒の枠の中で、ほかの呼び出しがあれば 1 回だけ待ち、それでも空かなければ 429 にする。
 * Valkey が使えなければ管理せずに呼ぶ（外部の 429 はそのまま返す）。
 */
export class ApiCallPacer {
  constructor(
    private readonly store: RateLimitStore,
    private readonly logger: Logger,
    private readonly wait: (ms: number) => Promise<unknown> = sleep,
  ) {}

  async acquire(service: string, appId: string): Promise<void> {
    // アプリ ID はキーにそのまま出さない
    const key = `api-pace:${service}:${createHash('sha256').update(appId).digest('hex').slice(0, 16)}`;
    try {
      if ((await this.store.hit(key, 1)) === 1) return;
      await this.wait(WAIT_MS);
      if ((await this.store.hit(key, 1)) === 1) return;
    } catch (error) {
      this.logger.warn('api_pace_unavailable', { service, error });
      return;
    }
    throw new ExternalServiceError(service, { rateLimited: true, message: `${service} call pace exceeded` });
  }
}
