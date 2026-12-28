/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 画像を表示するための、有効期限の短い署名付き URL を作るインターフェースです（AWS は CloudFront、ローカルは S3、#24）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ImageUrlSigner {
  /**
   * 画像の表示用の署名付き URL を作ります。
   *
   * @param key - 画像のキー
   * @param expiresInSeconds - 有効期限（秒）
   * @returns 署名付き URL
   */
  sign(key: string, expiresInSeconds: number): Promise<string>;
}
