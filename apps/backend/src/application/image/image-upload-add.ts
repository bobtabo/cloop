/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { FieldViolation } from '../../support/errors';
import { ValidationError } from '../../support/errors/validation-error';
import { isUploadContentType } from '../../domain/image';
import type { UploadVo } from '../../domain/image/valueobject/upload-vo';
import type { ImageUploadAddDto } from './dto/image-upload-add-dto';
import { type ImageService, UPLOAD_LIMITS } from './image-service';

/**
 * 画像の枚数分、一時領域へアップロードする署名付き URL（POST）を発行する UseCase クラスです（#24）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ImageUploadAdd {
  /**
   * コンストラクタです。
   *
   * @param service - 画像の Service
   */
  constructor(private readonly service: ImageService) {}

  /**
   * 画像の枚数分、アップロードの署名付き URL を発行します。
   *
   * @param dto - 入力の DTO
   * @returns 画像ごとのアップロードの受け付け
   */
  async execute(dto: ImageUploadAddDto): Promise<UploadVo[]> {
    const violations: FieldViolation[] = [];
    if (dto.contentTypes.length > UPLOAD_LIMITS.maxFiles) {
      violations.push({ field: 'files', code: 'too_long' });
    }
    dto.contentTypes.forEach((contentType, index) => {
      if (!isUploadContentType(contentType)) {
        violations.push({ field: `files[${index}].content_type`, code: 'invalid_value' });
      }
    });
    if (violations.length > 0) {
      throw new ValidationError(violations);
    }
    return Promise.all(dto.contentTypes.map((contentType) => this.service.createUpload(dto.userId, contentType)));
  }
}
