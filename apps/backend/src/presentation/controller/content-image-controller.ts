/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { ContentImageService, type ContentImageServiceDeps } from '../../application/image/content-image-service';
import { ContentImageUploadAdd } from '../../application/image/content-image-upload-add';
import { ContentImageUploadAddDto } from '../../application/image/dto/content-image-upload-add-dto';
import { assign } from '../../support/mappers/assign';
import type { AppEnv, BodyOf } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { UploadResponse } from '../response/upload-response';

/** コンテンツの本文の画像の Controller の依存。 */
export type ContentImageControllerDeps = Omit<AdminServiceDeps, 'logger'> & ContentImageServiceDeps;

/**
 * 管理サイトのコンテンツの本文の画像（アップロードの受け付け）の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ContentImageController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: ContentImageControllerDeps) {}

  /**
   * 画像の枚数分、アップロードの署名付き URL を発行します。
   *
   * @param c - Hono のコンテキスト
   * @returns アップロードの受け付けの応答
   */
  async add(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createAdminUploads'>;
    const dto = assign(new ContentImageUploadAddDto(), { ...body, accountId: requireAdminSession(c).adminId });
    const admin = new AdminService({ ...this.deps, logger: c.get('logger') });
    const uploads = await new ContentImageUploadAdd(admin, new ContentImageService(this.deps)).execute(dto);
    return c.json({ data: uploads.map((vo) => UploadResponse.upload(vo)) });
  }
}
