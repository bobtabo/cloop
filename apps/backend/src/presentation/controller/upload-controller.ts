/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { ImageUploadAddDto } from '../../application/image/dto/image-upload-add-dto';
import { ImageService, type ImageServiceDeps } from '../../application/image/image-service';
import { ImageUploadAdd } from '../../application/image/image-upload-add';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { UploadResponse } from '../response/upload-response';

/**
 * 画像のアップロードの API の Controller クラスです（#24）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UploadController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: ImageServiceDeps) {}

  /**
   * 画像の枚数分、アップロードの署名付き URL を発行します。
   *
   * @param c - リクエストのコンテキスト
   * @returns アップロードの受け付けの応答
   */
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
