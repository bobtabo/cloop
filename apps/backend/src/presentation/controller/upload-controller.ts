import type { Context } from 'hono';

import { ImageUploadAddDto } from '../../application/usecase/image/dto/image-upload-add-dto';
import { ImageService, type ImageServiceDeps } from '../../application/usecase/image/image-service';
import { ImageUploadAdd } from '../../application/usecase/image/image-upload-add';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { UploadResponse } from '../response/upload-response';

/** 画像のアップロードの API（#24）。 */
export class UploadController {
  constructor(private readonly deps: ImageServiceDeps) {}

  async add(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createUploads'>;
    const dto = new ImageUploadAddDto(
      requireUserId(c),
      body.files.map((file) => file.content_type),
    );
    const uploads = await new ImageUploadAdd(new ImageService(this.deps)).execute(dto);
    return c.json({ data: uploads.map((vo) => UploadResponse.upload(vo)) });
  }
}
