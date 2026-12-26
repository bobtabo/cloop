/**
 * 画像を整える（#24）。EXIF（位置情報など）を除き、形式（JPEG）を確かめる。
 * 受け付けられない画像は InvalidImageError を投げる。同じ画像に何度かけても結果は変わらない。
 */
export interface ImageSanitizer {
  sanitize(image: Uint8Array): Uint8Array;
}
