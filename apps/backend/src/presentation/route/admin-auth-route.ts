/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { AdminAuthController, type AdminAuthControllerDeps } from '../controller/admin-auth-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 管理者の認証のルートを返します。
 *
 * @param deps - Controller の依存と、管理者の認証のミドルウェア
 * @returns ルート
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function adminAuthRoute(deps: AdminAuthControllerDeps & { authenticateAdmin: Authenticator }) {
  const controller = new AdminAuthController(deps);

  return new Hono<AppEnv>()
    .post('/admin/auth/login', validate('adminLogin'), (c) => controller.login(c))
    .post('/admin/auth/logout', deps.authenticateAdmin, (c) => controller.logout(c))
    .get('/admin/auth/me', deps.authenticateAdmin, (c) => controller.me(c));
}
