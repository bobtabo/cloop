/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';

import { MaintenanceCurrentDetail } from '../../application/maintenance/maintenance-current-detail';
import { MaintenanceService, type MaintenanceServiceDeps } from '../../application/maintenance/maintenance-service';
import type { AppEnv } from '../http/env';
import { MaintenanceResponse } from '../response/maintenance-response';

/** メンテナンス中も止めない API のパス（管理サイト・ヘルスチェック・公開中のコンテンツ）。 */
const ALWAYS_OPEN = [/^\/api\/admin(\/|$)/, /^\/api\/health$/, /^\/api\/announcements(\/|$)/, /^\/api\/policies(\/|$)/];

/**
 * メンテナンス中は、利用者の API に 503（under_maintenance）と、スマホアプリに出す知らせを返すミドルウェアを作ります。
 *
 * @param deps - メンテナンスの Service の依存（ロガーを除く）
 * @returns ミドルウェア
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function maintenanceGuard(deps: Omit<MaintenanceServiceDeps, 'logger'>): MiddlewareHandler<AppEnv> {
  return createMiddleware<AppEnv>(async (c, next) => {
    if (c.req.method === 'OPTIONS' || ALWAYS_OPEN.some((path) => path.test(c.req.path))) return next();
    const notice = await new MaintenanceCurrentDetail(
      new MaintenanceService({ ...deps, logger: c.get('logger') }),
    ).execute();
    if (notice === null) return next();
    return c.json(MaintenanceResponse.underMaintenance(notice), 503);
  });
}
