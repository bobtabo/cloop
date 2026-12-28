/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { RegistrationPhoto } from '../types';

/**
 * 縮小した画像の長辺の上限（画素）。
 * 解析では、サーバーがさらに縮めて AI に送ります。
 */
export const MAX_LONG_EDGE = 2048;

/** JPEG の画質（0〜1）。 */
export const JPEG_QUALITY = 0.85;

/**
 * 撮影・選択した画像を、長辺を縮めた JPEG にします（#24）。
 * 描き直すため、EXIF（位置情報など）は含めません。
 *
 * @param photo - 撮影・選択した画像
 * @returns JPEG の画像の URI（端末の一時ファイル）
 */
export async function toJpeg(photo: RegistrationPhoto): Promise<string> {
  const context = ImageManipulator.manipulate(photo.uri);
  try {
    const longEdge = Math.max(photo.width, photo.height);
    if (longEdge > MAX_LONG_EDGE) {
      // 長いほうの辺を上限に合わせる（もう一方は縦横比を保つ）
      context.resize(photo.width >= photo.height ? { width: MAX_LONG_EDGE } : { height: MAX_LONG_EDGE });
    }
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
      return result.uri;
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
