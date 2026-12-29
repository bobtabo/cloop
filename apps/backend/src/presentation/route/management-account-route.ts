/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import {
  ManagementAccountController,
  type ManagementAccountControllerDeps,
} from '../controller/management-account-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 管理サイトのアカウント（一覧・利用承認）のルートを作ります。
 *
 * @param deps - Controller の依存と、管理サイトの認証
 * @returns ルート
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function managementAccountRoute(deps: ManagementAccountControllerDeps & { authenticateAdmin: Authenticator }) {
  const controller = new ManagementAccountController(deps);
  return new Hono<AppEnv>()
    .get('/admin/accounts', deps.authenticateAdmin, validate('listManagementAccounts'), (c) => controller.list(c))
    .post(
      '/admin/accounts/:id/approvals/store',
      deps.authenticateAdmin,
      validate('storeManagementAccountApproval'),
      (c) => controller.approve(c),
    );
}
