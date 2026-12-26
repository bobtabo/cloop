import type { UploadVo } from '../../domain/image/valueobject/upload-vo';

/** 画像のアップロードの応答（値オブジェクト → API の形）。 */
export const UploadResponse = {
  upload(vo: UploadVo) {
    return { image_key: vo.imageKey, url: vo.url, fields: vo.fields, expires_at: vo.expiresAt.toISOString() };
  },
};
