/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { StaffController, type StaffControllerDeps } from '../controller/staff-controller';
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
export function staffRoute(deps: StaffControllerDeps & { authenticateAdmin: Authenticator }) {
  const controller = new StaffController(deps);
  return new Hono<AppEnv>()
    .get('/admin/staffs', deps.authenticateAdmin, validate('listStaffs'), (c) => controller.list(c))
    .post('/admin/staffs/:id/approvals/store', deps.authenticateAdmin, validate('storeStaffApproval'), (c) =>
      controller.approve(c),
    )
    .put('/admin/staffs/:id/update', deps.authenticateAdmin, validate('updateStaff'), (c) => controller.update(c))
    .delete('/admin/staffs/:id/delete', deps.authenticateAdmin, validate('deleteStaff'), (c) => controller.delete(c))
    .post('/admin/staffs/:id/reapplication/store', deps.authenticateAdmin, validate('storeStaffReapplication'), (c) =>
      controller.allowReapplication(c),
    )
    .get('/admin/staff-operations', deps.authenticateAdmin, validate('listStaffOperations'), (c) =>
      controller.operations(c),
    );
}
