import { routePath } from 'hono/route';
import { createMiddleware } from 'hono/factory';

import type { AppEnv } from '../http/env';

/**
 * 1 リクエスト 1 件のアクセスログ（info。#49）。メソッド・ルート（パスのパターン）・ステータス・処理時間を出す。
 * ルートはパスのパターン（`/api/items/:id`）にし、ID などの値を含めない。
 */
export const accessLog = () =>
  createMiddleware<AppEnv>(async (c, next) => {
    const started = performance.now();
    await next();
    c.get('logger').info('access', {
      method: c.req.method,
      route: routePath(c, -1),
      status: c.res.status,
      duration_ms: Math.round(performance.now() - started),
    });
  });
