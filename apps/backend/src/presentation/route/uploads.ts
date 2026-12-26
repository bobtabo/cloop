import { Hono } from 'hono';

import { createUploads } from '../../application/usecase/upload/create-uploads';
import type { ImageStorage } from '../../domain/image/gateway/image-storage';
import type { AppEnv, BodyOf } from '../http/env';
import { type Authenticator, requireUserId } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/** 画像のアップロード（#24）。 */
export function uploadsRoute(deps: { authenticate: Authenticator; storage: ImageStorage; createId: () => string }) {
  return new Hono<AppEnv>().post('/uploads/store', deps.authenticate, validate('createUploads'), async (c) => {
    const body = c.get('input').body as BodyOf<'createUploads'>;
    const uploads = await createUploads(deps, { userId: requireUserId(c), files: body.files });
    return c.json({
      data: uploads.map((upload) => ({
        image_key: upload.imageKey,
        url: upload.url,
        fields: upload.fields,
        expires_at: upload.expiresAt.toISOString(),
      })),
    });
  });
}
