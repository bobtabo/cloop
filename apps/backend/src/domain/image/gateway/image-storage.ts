/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** アップロード用の署名付き URL（POST）。 */
export type UploadPost = {
  url: string;
  /** フォームに含める項目（署名・ポリシーなど）。 */
  fields: Record<string, string>;
  expiresAt: Date;
};

/**
 * 画像の保存先のインターフェースです（#24、実装は S3）。
 * 使えないとき（接続の失敗など）は ExternalServiceError を投げます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ImageStorage {
  /**
   * クライアントが直接アップロードするための署名付き URL（POST）を発行します。
   * 形式とサイズの上限を条件に含めます。
   *
   * @param key - 画像のキー
   * @param options - 形式・サイズの上限・有効期限（秒）
   * @returns 署名付き URL と、送るフォームの項目
   */
  createUploadPost(
    key: string,
    options: { contentType: string; maxBytes: number; expiresInSeconds: number },
  ): Promise<UploadPost>;
  /**
   * 画像を読みます。
   *
   * @param key - 画像のキー
   * @returns 画像。
   * 無ければ null
   */
  read(key: string): Promise<Uint8Array | null>;
  /**
   * 画像があるかを返します（中身は読みません）。
   *
   * @param key - 画像のキー
   * @returns あれば true
   */
  exists(key: string): Promise<boolean>;
  /**
   * 画像を書きます。
   *
   * @param key - 画像のキー
   * @param body - 画像のバイト列
   * @param contentType - Content-Type
   */
  write(key: string, body: Uint8Array, contentType: string): Promise<void>;
  /**
   * 画像を削除します（無いキーは何もしません）。
   *
   * @param keys - 画像のキーの一覧
   */
  delete(keys: readonly string[]): Promise<void>;
  /**
   * 接頭辞で始まる画像を、過去のバージョンも含めてすべて削除します（退会、#30）。
   *
   * @param prefix - キーの接頭辞
   * @returns 削除した数
   */
  deletePrefix(prefix: string): Promise<number>;
}
