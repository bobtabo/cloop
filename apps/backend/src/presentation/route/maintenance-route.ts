/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { MaintenanceController, type MaintenanceControllerDeps } from '../controller/maintenance-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 管理サイトのメンテナンス管理の Route を作ります。
 *
 * @param deps - Controller の依存と、管理サイトの認証
 * @returns ルート
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function maintenanceRoute(deps: MaintenanceControllerDeps & { authenticateAdmin: Authenticator }) {
  const controller = new MaintenanceController(deps);
  return new Hono<AppEnv>()
    .get('/admin/maintenances', deps.authenticateAdmin, validate('listMaintenances'), (c) => controller.list(c))
    .post('/admin/maintenances/store', deps.authenticateAdmin, validate('storeMaintenance'), (c) => controller.store(c))
    .patch('/admin/maintenances/:id/finish', deps.authenticateAdmin, validate('finishMaintenance'), (c) =>
      controller.finish(c),
    )
    .patch('/admin/maintenances/:id/cancel', deps.authenticateAdmin, validate('cancelMaintenance'), (c) =>
      controller.cancel(c),
    );
}
