import { BusinessRuleError } from '../../../domain/error';
import { isUploadKeyOf, itemImageKey } from '../../../domain/image';
import type { ImageSanitizer } from '../../../domain/image/gateway/image-sanitizer';
import type { ImageStorage } from '../../../domain/image/gateway/image-storage';
import { InvalidImageError } from '../../../domain/image/gateway/invalid-image-error';

/** 画像のユースケースに共通の処理（一時領域の画像の読み込み・保存領域への保存。#24）。 */
export class ImageService {
  constructor(private readonly deps: { storage: ImageStorage; sanitizer: ImageSanitizer; createId: () => string }) {}

  /**
   * 一時領域の画像を、EXIF を除いて形式を確かめてから読む。画像解析のジョブが最初に使う。
   * ほかのユーザーのキー・期限切れ・受け付けられない画像は 400（image_not_found）。アップロードからやり直してもらう。
   */
  async loadUploaded(userId: number, imageKey: string): Promise<Uint8Array> {
    if (!isUploadKeyOf(userId, imageKey)) {
      throw new BusinessRuleError('image_not_found');
    }
    const image = await this.deps.storage.read(imageKey);
    if (!image) {
      throw new BusinessRuleError('image_not_found');
    }
    try {
      return this.deps.sanitizer.sanitize(image);
    } catch (error) {
      if (error instanceof InvalidImageError) {
        throw new BusinessRuleError('image_not_found', error.message);
      }
      throw error;
    }
  }

  /**
   * 登録を確定したときに、一時領域の画像を保存領域（items/）に保存し、保存先のキーを返す。
   * 保存する画像は EXIF を除いたもの（クライアントの処理だけに頼らない）。
   */
  async promoteUploaded(userId: number, imageKey: string): Promise<string> {
    const image = await this.loadUploaded(userId, imageKey);
    const key = itemImageKey(userId, this.deps.createId());
    await this.deps.storage.write(key, image, 'image/jpeg');
    return key;
  }
}
