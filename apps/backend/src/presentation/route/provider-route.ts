/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { ProviderController, type ProviderControllerDeps } from '../controller/provider-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 認証プロバイダーの連携のルート（URL・ミドルウェアと ProviderController の対応付け）を作ります。
 *
 * @param deps - Controller の部品と認証のミドルウェア
 * @returns ルート
 */
export function providerRoute(deps: ProviderControllerDeps & { authenticate: Authenticator }) {
  const controller = new ProviderController(deps);

  return new Hono<AppEnv>()
    .get('/providers', deps.authenticate, (c) => controller.list(c))
    .post('/providers/store', deps.authenticate, validate('createProvider'), (c) => controller.add(c))
    .delete('/providers/:provider/delete', deps.authenticate, validate('deleteProvider'), (c) => controller.delete(c));
}
