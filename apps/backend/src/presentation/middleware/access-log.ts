/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { routePath } from 'hono/route';
import { createMiddleware } from 'hono/factory';

import type { AppEnv } from '../http/env';

/**
 * 1 リクエスト 1 件のアクセスログ（info、#49）を出すミドルウェアを作ります。
 * メソッド・ルート（パスのパターン）・ステータス・処理時間を出します。
 * ルートはパスのパターン（`/api/items/:id`）にし、ID などの値を含めません。
 *
 * @returns ミドルウェア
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
