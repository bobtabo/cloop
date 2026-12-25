import { createMiddleware } from 'hono/factory';

import type { RateLimitStore } from '../../application/port/rate-limit-store';
import { RateLimitError } from '../../domain/error';
import { userKey } from '../../infrastructure/cache/keys';
import { serializeError } from '../../infrastructure/logging/logger';
import type { AppEnv } from '../http/env';

export type RateLimitRule = {
  /** 制限の名前（キーとログに使う。例：item_analysis・suggestion・product_search）。 */
  name: string;
  /** 時間の枠（秒）の中で受け付ける回数。 */
  limit: number;
  windowSeconds: number;
};

/**
 * ユーザーごとの回数の制限（#29）。費用のかかる API（外部 API を呼ぶもの）に付ける。認証のミドルウェアの後に置く。
 * - 時間の枠ごとに回数を数え、超えたら 429（too_many_requests）にする
 * - 数え先（Valkey）が使えないときは、制限を確かめずに処理を続ける（WAF・API Gateway の制限は残るため。#23・#29）
 */
export const rateLimit = (store: RateLimitStore, rule: RateLimitRule) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const userId = c.get('userId');
    if (userId === undefined) {
      throw new Error('rateLimit は認証のミドルウェアの後に置いてください');
    }
    let count: number | null = null;
    try {
      count = await store.hit(userKey('rate-limit', userId, rule.name), rule.windowSeconds);
    } catch (error) {
      c.get('logger').warn('rate_limit_unavailable', { limit_name: rule.name, error: serializeError(error) });
    }
    if (count !== null && count > rule.limit) {
      c.header('Retry-After', String(rule.windowSeconds));
      throw new RateLimitError(rule.name);
    }
    await next();
  });
