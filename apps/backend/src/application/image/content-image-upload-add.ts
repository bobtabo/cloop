/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UploadVo } from '../../domain/image/valueobject/upload-vo';
import type { AdminService } from '../admin/admin-service';
import type { ContentImageService } from './content-image-service';
import type { ContentImageUploadAddDto } from './dto/content-image-upload-add-dto';

/**
 * コンテンツの本文の画像のアップロードを受け付ける UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ContentImageUploadAdd {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param images - 本文の画像の Service
   */
  constructor(
    private readonly admin: AdminService,
    private readonly images: ContentImageService,
  ) {}

  /**
   * 画像の枚数分、一時領域へアップロードする署名付き URL（POST）を発行します。
   *
   * @param dto - 入力の DTO
   * @returns アップロードの受け付け
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws ValidationError 受け付けない形式・枚数が多すぎるとき
   */
  async execute(dto: ContentImageUploadAddDto): Promise<UploadVo[]> {
    await this.admin.requireRole(dto.accountId, 'operator');
    return this.images.createUploads(dto.files.map((file) => file.content_type));
  }
}
