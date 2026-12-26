import { Hono } from 'hono';

import type { ImageServiceDeps } from '../../application/usecase/image/image-service';
import { UploadController } from '../controller/upload-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/** 画像のアップロードのルート（#24）。 */
export function uploadRoute(deps: ImageServiceDeps & { authenticate: Authenticator }) {
  const controller = new UploadController(deps);
  return new Hono<AppEnv>().post('/uploads/store', deps.authenticate, validate('createUploads'), (c) =>
    controller.add(c),
  );
}
