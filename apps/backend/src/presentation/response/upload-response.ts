/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UploadVo } from '../../domain/image/valueobject/upload-vo';
import { toSnakeCase } from '../../support/mappers/case';

/** 画像のアップロードの応答（値オブジェクト → API の形）。 */
export const UploadResponse = {
  upload(vo: UploadVo) {
    // フォームの項目（署名など）は、S3 が決めた名前のまま返す
    return toSnakeCase(vo, { keep: ['fields'] });
  },
};
