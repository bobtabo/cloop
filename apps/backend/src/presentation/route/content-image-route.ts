/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { ContentImageController, type ContentImageControllerDeps } from '../controller/content-image-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 管理サイトのコンテンツの本文の画像の Route を作ります。
 *
 * @param deps - Controller の依存と、管理サイトの認証
 * @returns ルート
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function contentImageRoute(deps: ContentImageControllerDeps & { authenticateAdmin: Authenticator }) {
  const controller = new ContentImageController(deps);
  return new Hono<AppEnv>().post('/admin/uploads/store', deps.authenticateAdmin, validate('createAdminUploads'), (c) =>
    controller.add(c),
  );
}
