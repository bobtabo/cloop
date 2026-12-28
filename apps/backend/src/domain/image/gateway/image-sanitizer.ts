/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 画像を整えるインターフェースです（#24）。
 * EXIF（位置情報など）を除き、形式（JPEG）を確かめます。
 * 同じ画像に何度かけても結果は変わりません。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ImageSanitizer {
  /**
   * 画像の EXIF を除き、形式を確かめます。
   *
   * @param image - 元の画像
   * @returns EXIF を除いた JPEG
   * @throws InvalidImageError 受け付けられない画像のとき
   */
  sanitize(image: Uint8Array): Uint8Array;
}
