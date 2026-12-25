import { BusinessRuleError } from '../../../domain/error';
import { isUploadKeyOf, itemImageKey } from '../../../domain/image';
import { type ImageSanitizer, type ImageStorage, InvalidImageError } from '../../port/image-storage';

export type UploadedImageDeps = { storage: ImageStorage; sanitizer: ImageSanitizer };

/**
 * 一時領域の画像を、EXIF を除いて形式を確かめてから読む（#24）。画像解析のジョブ（#133）が最初に使う。
 * ほかのユーザーのキー・期限切れ・受け付けられない画像は 400（image_not_found）。アップロードからやり直してもらう。
 */
export async function loadUploadedImage(
  deps: UploadedImageDeps,
  input: { userId: number; imageKey: string },
): Promise<Uint8Array> {
  if (!isUploadKeyOf(input.userId, input.imageKey)) {
    throw new BusinessRuleError('image_not_found');
  }
  const image = await deps.storage.read(input.imageKey);
  if (!image) {
    throw new BusinessRuleError('image_not_found');
  }
  try {
    return deps.sanitizer.sanitize(image);
  } catch (error) {
    if (error instanceof InvalidImageError) {
      throw new BusinessRuleError('image_not_found', error.message);
    }
    throw error;
  }
}

/**
 * 登録を確定したときに、一時領域の画像を保存領域（items/）に保存し、保存先のキーを返す（#24）。
 * 保存する画像は EXIF を除いたもの（クライアントの処理だけに頼らない）。アイテムの登録（#134）が使う。
 */
export async function promoteUploadedImage(
  deps: UploadedImageDeps & { createId: () => string },
  input: { userId: number; imageKey: string },
): Promise<string> {
  const image = await loadUploadedImage(deps, input);
  const key = itemImageKey(input.userId, deps.createId());
  await deps.storage.write(key, image, 'image/jpeg');
  return key;
}
