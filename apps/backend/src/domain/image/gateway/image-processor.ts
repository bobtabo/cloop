/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { RatioBox } from '../../item-analysis';

/**
 * 画素を扱う画像の処理のインターフェースです（#24・#35、実装は JPEG のデコード・エンコード）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ImageProcessor {
  /**
   * 解析に使う画像を用意します。
   * デコードは 1 回で済ませます。
   * AI と切り出しで同じ向き・同じ比率の画像を使うため、矩形は比率でやり取りします。
   *
   * @param jpeg - アップロードされた JPEG
   * @param maxSide - AI に送る画像の長辺の最大の画素数
   * @returns image（EXIF の向きを画素に反映した JPEG、切り出しに使う）と preview（image を長辺 maxSide 以下に縮めた JPEG、AI に送る）
   */
  prepare(jpeg: Uint8Array, maxSide: number): { image: Uint8Array; preview: Uint8Array };
  /**
   * 比率の矩形ごとに、切り出した JPEG（メタデータを持たない）を作ります。
   * デコードは 1 回で済ませます。
   *
   * @param jpeg - 切り出す元の JPEG（向きを画素に反映済み）
   * @param boxes - 切り出す範囲の一覧
   * @returns 矩形ごとの JPEG
   */
  crop(jpeg: Uint8Array, boxes: readonly RatioBox[]): Uint8Array[];
}
