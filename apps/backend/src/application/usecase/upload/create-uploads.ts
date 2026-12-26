import { isUploadContentType, uploadImageKey } from '../../../domain/image';
import { type FieldViolation, ValidationError } from '../../../domain/error';
import type { ImageStorage, UploadPost } from '../../../domain/image/gateway/image-storage';

/** アップロードの上限（#24「長辺の上限・枚数・容量の上限は実装時に決める」）。 */
export const UPLOAD_LIMITS = {
  /** 1 回に発行する枚数（全身写真などをまとめて解析する枚数の上限）。 */
  maxFiles: 10,
  /** 1 枚の容量（クライアントで長辺を縮小した JPEG を想定）。 */
  maxBytes: 10 * 1024 * 1024,
  /** 署名付き URL の有効期限（短くする）。 */
  expiresInSeconds: 5 * 60,
} as const;

export type CreateUploadsInput = { userId: number; files: readonly { content_type: string }[] };
export type CreatedUpload = UploadPost & { imageKey: string };

/**
 * 画像の枚数分、一時領域へアップロードする署名付き URL（POST）を発行する（#24）。
 * 画像のキーはユーザー ID とランダムな ID で組み立てる。
 */
export async function createUploads(
  deps: { storage: ImageStorage; createId: () => string },
  input: CreateUploadsInput,
): Promise<CreatedUpload[]> {
  const violations: FieldViolation[] = [];
  if (input.files.length > UPLOAD_LIMITS.maxFiles) {
    violations.push({ field: 'files', code: 'too_long' });
  }
  input.files.forEach((file, index) => {
    if (!isUploadContentType(file.content_type)) {
      violations.push({ field: `files[${index}].content_type`, code: 'invalid_value' });
    }
  });
  if (violations.length > 0) {
    throw new ValidationError(violations);
  }
  return Promise.all(
    input.files.map(async (file) => {
      const imageKey = uploadImageKey(input.userId, deps.createId());
      const post = await deps.storage.createUploadPost(imageKey, {
        contentType: file.content_type,
        maxBytes: UPLOAD_LIMITS.maxBytes,
        expiresInSeconds: UPLOAD_LIMITS.expiresInSeconds,
      });
      return { imageKey, ...post };
    }),
  );
}
