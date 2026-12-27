/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import type { ImageServiceDeps } from '../../application/image/image-service';
import { UploadController } from '../controller/upload-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 画像のアップロードのルート（#24）を作ります。
 *
 * @param deps - Controller の部品と認証のミドルウェア
 * @returns ルート
 */
export function uploadRoute(deps: ImageServiceDeps & { authenticate: Authenticator }) {
  const controller = new UploadController(deps);
  return new Hono<AppEnv>().post('/uploads/store', deps.authenticate, validate('createUploads'), (c) =>
    controller.add(c),
  );
}
