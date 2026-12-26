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
