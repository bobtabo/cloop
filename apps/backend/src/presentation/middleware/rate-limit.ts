/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMiddleware } from 'hono/factory';

import type { RateLimitStore } from '../../support/cache/rate-limit-store';
import { RateLimitError } from '../../errors/rate-limit-error';
import { userKey } from '../../infrastructure/storage/valkey/keys';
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
 * ユーザーごとの回数の制限（#29）のミドルウェアを作ります。費用のかかる API（外部 API を呼ぶもの）に付けます。認証のミドルウェアの後に置きます。
 *
 * - 時間の枠ごとに回数を数え、超えたら 429（too_many_requests）にします
 * - 数え先（Valkey）が使えないときは、制限を確かめずに処理を続けます（WAF・API Gateway の制限は残るためです。#23・#29）
 *
 * @param store - 回数制限の数え先
 * @param rule - 回数制限の規則
 * @returns ミドルウェア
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
