/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { DebugController, type DebugControllerDeps } from '../controller/debug-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 管理サイトのデバッグのメニューの Route を作ります。
 * 設定で有効にしたとき（ローカル・テストだけ）にだけつなぎます。
 *
 * @param deps - Controller が使う部品と、管理サイトの認証
 * @returns Route
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function debugRoute(deps: DebugControllerDeps & { authenticateAdmin: Authenticator }) {
  const controller = new DebugController(deps);
  return new Hono<AppEnv>().post(
    '/admin/debug/staffs/store',
    deps.authenticateAdmin,
    validate('storeDebugStaff'),
    (c) => controller.storeStaff(c),
  );
}
