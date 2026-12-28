/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import jpeg from 'jpeg-js';

import type { ImageProcessor } from '../../domain/image/gateway/image-processor';
import { InvalidImageError } from '../../domain/image/gateway/invalid-image-error';
import type { RatioBox } from '../../domain/item-analysis';
import { readExifOrientation } from './jpeg-sanitizer';

/** 作り直す JPEG の画質（切り出した画像はアイテムの画像として保存するため、高めにする）。 */
const QUALITY = 90;

/**
 * デコードに使ってよいメモリーの上限（MB）。
 * 大きすぎる画像で Lambda のメモリーを使い切らない。
 */
const MAX_MEMORY_MB = 512;

type Raster = { width: number; height: number; data: Uint8Array };

/**
 * JPEG の APP1（EXIF）から向きを読みます。
 * スキャンの始まりまでを見ます。
 *
 * @param data - JPEG のバイト列
 * @returns 向き（1〜8）。
 * 無ければ 1（そのまま）
 */
export function readJpegOrientation(data: Uint8Array): number {
  let pos = 2;
  while (pos + 4 <= data.length && data[pos] === 0xff) {
    const marker = data[pos + 1]!;
    if (marker === 0xda || marker === 0xd9) break;
    const length = (data[pos + 2]! << 8) | data[pos + 3]!;
    if (length < 2) break;
    if (marker === 0xe1) {
      const orientation = readExifOrientation(data, pos + 4, Math.min(pos + 2 + length, data.length));
      if (orientation !== null) return orientation;
    }
    pos += 2 + length;
  }
  return 1;
}

/**
 * JPEG を画素にデコードします。
 *
 * @param data - JPEG のバイト列
 * @returns 画素
 * @throws InvalidImageError デコードできないとき
 */
function decode(data: Uint8Array): Raster {
  try {
    const image = jpeg.decode(data, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: MAX_MEMORY_MB });
    return { width: image.width, height: image.height, data: image.data };
  } catch (error) {
    throw new InvalidImageError(`JPEG を読めません: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** AI に送る縮めた画像の画質（判定に足りる画質で、送る量を抑える）。 */
const PREVIEW_QUALITY = 85;

/**
 * 画素を JPEG にエンコードします。
 *
 * @param raster - 画素
 * @param quality - JPEG の品質
 * @returns JPEG のバイト列
 */
const encode = (raster: Raster, quality = QUALITY): Uint8Array => Uint8Array.from(jpeg.encode(raster, quality).data);

/**
 * EXIF の向き（1〜8）を画素に反映します。
 * 元の画像の (x, y) が、表示する画像のどこに来るかを向きごとに決めます（5〜8 は幅と高さが入れ替わります）。
 *
 * @param source - 元の値
 * @param orientation - EXIF の向き
 * @returns 向きを反映した画素
 */
export function applyOrientation(source: Raster, orientation: number): Raster {
  if (orientation === 1) return source;
  const { width: w, height: h } = source;
  const swap = orientation >= 5;
  const width = swap ? h : w;
  const height = swap ? w : h;
  const data = new Uint8Array(width * height * 4);
  const target = (x: number, y: number): [number, number] => {
    switch (orientation) {
      case 2:
        return [w - 1 - x, y];
      case 3:
        return [w - 1 - x, h - 1 - y];
      case 4:
        return [x, h - 1 - y];
      case 5:
        return [y, x];
      case 6:
        return [h - 1 - y, x];
      case 7:
        return [h - 1 - y, w - 1 - x];
      case 8:
        return [y, w - 1 - x];
      default:
        return [x, y];
    }
  };
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const [tx, ty] = target(x, y);
      const from = (y * w + x) * 4;
      data.set(source.data.subarray(from, from + 4), (ty * width + tx) * 4);
    }
  }
  return { width, height, data };
}

/**
 * 比率の矩形を、画素の範囲にします（少なくとも 1 画素、画像の範囲に収めます）。
 *
 * @param box - 比率の矩形
 * @param width - 画像の幅
 * @param height - 画像の高さ
 * @returns 画素の範囲
 */
export function pixelBox(box: RatioBox, width: number, height: number) {
  const left = Math.min(width - 1, Math.max(0, Math.floor(box.x * width)));
  const top = Math.min(height - 1, Math.max(0, Math.floor(box.y * height)));
  const right = Math.max(left + 1, Math.min(width, Math.ceil((box.x + box.width) * width)));
  const bottom = Math.max(top + 1, Math.min(height, Math.ceil((box.y + box.height) * height)));
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * 長辺が maxSide 以下になるよう縮めます（面積の平均、縮める必要が無ければそのまま）。
 * 縮めた先の 1 画素に入る元の画素の平均をとるため、細かい柄でもちらつきにくくなります。
 *
 * @param source - 元の値
 * @param maxSide - 長辺の最大の画素数
 * @returns 縮めた画素
 */
export function downscale(source: Raster, maxSide: number): Raster {
  const scale = maxSide / Math.max(source.width, source.height);
  if (scale >= 1) return source;
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const data = new Uint8Array(width * height * 4);
  const xRatio = source.width / width;
  const yRatio = source.height / height;
  for (let ty = 0; ty < height; ty += 1) {
    const y0 = Math.floor(ty * yRatio);
    const y1 = Math.max(y0 + 1, Math.floor((ty + 1) * yRatio));
    for (let tx = 0; tx < width; tx += 1) {
      const x0 = Math.floor(tx * xRatio);
      const x1 = Math.max(x0 + 1, Math.floor((tx + 1) * xRatio));
      const sum = [0, 0, 0, 0];
      for (let y = y0; y < y1; y += 1) {
        let offset = (y * source.width + x0) * 4;
        for (let x = x0; x < x1; x += 1) {
          sum[0]! += source.data[offset]!;
          sum[1]! += source.data[offset + 1]!;
          sum[2]! += source.data[offset + 2]!;
          sum[3]! += source.data[offset + 3]!;
          offset += 4;
        }
      }
      const count = (y1 - y0) * (x1 - x0);
      data.set(
        sum.map((value) => Math.round(value / count)),
        (ty * width + tx) * 4,
      );
    }
  }
  return { width, height, data };
}

/**
 * JPEG の画素を扱うクラスです（jpeg-js、ネイティブのライブラリに頼らず、Lambda でそのまま動きます）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class JpegImageProcessor implements ImageProcessor {
  /**
   * {@inheritDoc ImageProcessor.prepare}
   */
  prepare(image: Uint8Array, maxSide: number): { image: Uint8Array; preview: Uint8Array } {
    const orientation = readJpegOrientation(image);
    const raster = decode(image);
    const oriented = applyOrientation(raster, orientation);
    const normalized = orientation === 1 ? image : encode(oriented);
    const small = downscale(oriented, maxSide);
    return { image: normalized, preview: small === oriented ? normalized : encode(small, PREVIEW_QUALITY) };
  }

  /**
   * {@inheritDoc ImageProcessor.crop}
   */
  crop(image: Uint8Array, boxes: readonly RatioBox[]): Uint8Array[] {
    if (boxes.length === 0) return [];
    const source = decode(image);
    return boxes.map((box) => {
      const area = pixelBox(box, source.width, source.height);
      const data = new Uint8Array(area.width * area.height * 4);
      for (let y = 0; y < area.height; y += 1) {
        const from = ((area.top + y) * source.width + area.left) * 4;
        data.set(source.data.subarray(from, from + area.width * 4), y * area.width * 4);
      }
      return encode({ width: area.width, height: area.height, data });
    });
  }
}
