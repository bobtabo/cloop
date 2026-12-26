/** アップロード用の署名付き URL（POST）。 */
export type UploadPost = {
  url: string;
  /** フォームに含める項目（署名・ポリシーなど）。 */
  fields: Record<string, string>;
  expiresAt: Date;
};

/**
 * 画像の保存先（#24。実装は S3）。
 * 使えないとき（接続の失敗など）は ExternalServiceError を投げる。
 */
export interface ImageStorage {
  /** クライアントが直接アップロードするための署名付き URL（POST）を発行する。形式とサイズの上限を条件に含める。 */
  createUploadPost(
    key: string,
    options: { contentType: string; maxBytes: number; expiresInSeconds: number },
  ): Promise<UploadPost>;
  /** 画像を読む。無ければ null。 */
  read(key: string): Promise<Uint8Array | null>;
  write(key: string, body: Uint8Array, contentType: string): Promise<void>;
  /** 画像を消す（無いキーは何もしない）。 */
  delete(keys: readonly string[]): Promise<void>;
  /** 接頭辞で始まる画像を、過去のバージョンも含めてすべて消し、消した数を返す（退会。#30）。 */
  deletePrefix(prefix: string): Promise<number>;
}

/** 画像を表示するための、有効期限の短い署名付き URL を作る（AWS は CloudFront、ローカルは S3。#24）。 */
export interface ImageUrlSigner {
  sign(key: string, expiresInSeconds: number): Promise<string>;
}

/** 画像の中身が受け付けられない（JPEG でない・壊れている）。 */
export class InvalidImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidImageError';
  }
}

/**
 * 画像を整える（#24）。EXIF（位置情報など）を除き、形式（JPEG）を確かめる。
 * 受け付けられない画像は InvalidImageError を投げる。同じ画像に何度かけても結果は変わらない。
 */
export interface ImageSanitizer {
  sanitize(image: Uint8Array): Uint8Array;
}
