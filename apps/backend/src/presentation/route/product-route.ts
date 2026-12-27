/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { ProductController, type ProductControllerDeps } from '../controller/product-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 商品情報連携のルート（#5・#35）を作ります。
 *
 * @param deps - Controller の部品と認証のミドルウェア
 * @returns ルート
 */
export function productRoute(deps: ProductControllerDeps & { authenticate: Authenticator }) {
  const controller = new ProductController(deps);
  return new Hono<AppEnv>()
    .post('/items/:id/product/store', deps.authenticate, validate('createItemProduct'), (c) => controller.add(c))
    .delete('/items/:id/product/delete', deps.authenticate, validate('deleteItemProduct'), (c) => controller.delete(c));
}
