/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 縮小した画像の長辺の上限（画素）。
 * 解析では、サーバーがさらに縮めて AI に送ります。
 */
export const MAX_LONG_EDGE = 2048;

/** JPEG の画質（0〜1）。 */
export const JPEG_QUALITY = 0.85;

/**
 * 選んだ画像を、長辺を縮めた JPEG にします（#24）。
 * 描き直すため、EXIF（位置情報など）は含めません。
 * 向きは、撮影したときの向き（EXIF の Orientation）を画素に反映します。
 *
 * @param file - 選んだ画像
 * @returns JPEG の画像
 */
export async function toJpeg(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, MAX_LONG_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('画像を描けません');
    // 透過のある画像（PNG など）は、白地にする（JPEG は透過を持てないため）
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('JPEG にできません'))),
        'image/jpeg',
        JPEG_QUALITY,
      ),
    );
  } finally {
    bitmap.close();
  }
}
