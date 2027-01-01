/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { AdminUserController, type AdminUserControllerDeps } from '../controller/admin-user-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 管理サイトのユーザー管理（スマホアプリの利用者）の Route を作ります。
 *
 * @param deps - Controller の依存と、管理サイトの認証
 * @returns ルート
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function adminUserRoute(deps: AdminUserControllerDeps & { authenticateAdmin: Authenticator }) {
  const controller = new AdminUserController(deps);
  return new Hono<AppEnv>()
    .get('/admin/users', deps.authenticateAdmin, validate('listAdminUsers'), (c) => controller.list(c))
    .get('/admin/users/:id', deps.authenticateAdmin, validate('getAdminUser'), (c) => controller.detail(c))
    .post('/admin/users/:id/suspension/store', deps.authenticateAdmin, validate('storeUserSuspension'), (c) =>
      controller.suspend(c),
    )
    .delete('/admin/users/:id/suspension/delete', deps.authenticateAdmin, validate('deleteUserSuspension'), (c) =>
      controller.unsuspend(c),
    )
    .delete('/admin/users/:id/sessions/delete', deps.authenticateAdmin, validate('deleteUserSessions'), (c) =>
      controller.deleteSessions(c),
    )
    .get('/admin/users/:id/operations', deps.authenticateAdmin, validate('listUserOperations'), (c) =>
      controller.operations(c),
    );
}
