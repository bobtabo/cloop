import { BusinessRuleError } from '../../../domain/error';
import { isUploadKeyOf, itemImageKey, uploadImageKey } from '../../../domain/image';
import type { ImageSanitizer } from '../../../domain/image/gateway/image-sanitizer';
import type { ImageStorage } from '../../../domain/image/gateway/image-storage';
import { InvalidImageError } from '../../../domain/image/gateway/invalid-image-error';
import { UploadVo } from '../../../domain/image/valueobject/upload-vo';

/** アップロードの上限（#24「長辺の上限・枚数・容量の上限は実装時に決める」）。 */
export const UPLOAD_LIMITS = {
  /** 1 回に発行する枚数（全身写真などをまとめて解析する枚数の上限）。 */
  maxFiles: 10,
  /** 1 枚の容量（クライアントで長辺を縮小した JPEG を想定）。 */
  maxBytes: 10 * 1024 * 1024,
  /** 署名付き URL の有効期限（短くする）。 */
  expiresInSeconds: 5 * 60,
} as const;

export type ImageServiceDeps = { storage: ImageStorage; sanitizer: ImageSanitizer; createId: () => string };

/** 画像のユースケースに共通の処理（アップロードの受け付け・一時領域の画像の読み込み・保存領域への保存。#24）。 */
export class ImageService {
  constructor(private readonly deps: ImageServiceDeps) {}

  /** 一時領域へアップロードする署名付き URL（POST）を 1 枚分発行する。画像のキーはユーザー ID とランダムな ID で組み立てる。 */
  async createUpload(userId: number, contentType: string): Promise<UploadVo> {
    const imageKey = uploadImageKey(userId, this.deps.createId());
    const post = await this.deps.storage.createUploadPost(imageKey, {
      contentType,
      maxBytes: UPLOAD_LIMITS.maxBytes,
      expiresInSeconds: UPLOAD_LIMITS.expiresInSeconds,
    });
    return new UploadVo(imageKey, post.url, post.fields, post.expiresAt);
  }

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
