/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import jpeg from 'jpeg-js';
import { describe, expect, it } from 'vitest';

import {
  applyOrientation,
  downscale,
  JpegImageProcessor,
  pixelBox,
  readJpegOrientation,
} from '../../../src/infrastructure/image/jpeg-image-processor';
import { orientationSegment } from '../../../src/infrastructure/image/jpeg-sanitizer';

const RED = [255, 0, 0];
const BLUE = [0, 0, 255];

/** 左半分が赤・右半分が青の JPEG（JPEG は劣化するため、色は大きな面で確かめる）。 */
function halves(width = 64, height = 32): Uint8Array {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      data.set([...(x < width / 2 ? RED : BLUE), 255], (y * width + x) * 4);
    }
  }
  return Uint8Array.from(jpeg.encode({ width, height, data }, 95).data);
}

/** SOI の後ろに向きの EXIF を入れる。 */
const withOrientation = (image: Uint8Array, orientation: number) =>
  Uint8Array.from([...image.subarray(0, 2), ...orientationSegment(orientation), ...image.subarray(2)]);

/** (x, y) の画素の色が、どちらの色に近いか。 */
function colorAt(image: Uint8Array, x: number, y: number) {
  const decoded = jpeg.decode(image, { useTArray: true });
  const offset = (y * decoded.width + x) * 4;
  const [r, , b] = decoded.data.subarray(offset, offset + 3);
  return { color: r! > b! ? 'red' : 'blue', width: decoded.width, height: decoded.height };
}

describe('JpegImageProcessor', () => {
  const processor = new JpegImageProcessor();

  it('向きが正しく小さい画像は、作り直さずにそのまま返す', () => {
    const image = halves();
    const prepared = processor.prepare(image, 1536);
    expect(prepared.image).toBe(image);
    expect(prepared.preview).toBe(image);
  });

  it('向き 6（時計回りに 90 度）は、幅と高さを入れ替え、左半分を上に回す', () => {
    const image = withOrientation(halves(), 6);
    expect(readJpegOrientation(image)).toBe(6);
    const { image: normalized } = processor.prepare(image, 1536);
    expect(readJpegOrientation(normalized)).toBe(1);
    expect(colorAt(normalized, 16, 8)).toEqual({ color: 'red', width: 32, height: 64 });
    expect(colorAt(normalized, 16, 56).color).toBe('blue');
  });

  it('AI に送る画像は、向きを反映してから長辺を縮める（切り出しに使う画像は縮めない）', () => {
    const prepared = processor.prepare(withOrientation(halves(), 6), 16);
    expect(colorAt(prepared.preview, 4, 4)).toEqual({ color: 'red', width: 8, height: 16 });
    expect(colorAt(prepared.preview, 4, 12).color).toBe('blue');
    expect(colorAt(prepared.image, 0, 0)).toMatchObject({ width: 32, height: 64 });
  });

  it('比率の矩形ごとに切り出す', () => {
    const [left, right] = processor.crop(halves(), [
      { x: 0, y: 0, width: 0.25, height: 1 },
      { x: 0.75, y: 0, width: 0.25, height: 0.5 },
    ]);
    expect(colorAt(left!, 4, 4)).toEqual({ color: 'red', width: 16, height: 32 });
    expect(colorAt(right!, 4, 4)).toEqual({ color: 'blue', width: 16, height: 16 });
  });

  it('JPEG として読めない画像は InvalidImageError', () => {
    expect(() => processor.crop(Uint8Array.of(0xff, 0xd8, 0xff, 0xd9), [{ x: 0, y: 0, width: 1, height: 1 }])).toThrow(
      'JPEG を読めません',
    );
  });
});

describe('applyOrientation', () => {
  // 2×1 の画像（左が 1、右が 2）を、向きごとに表示の向きへ並べ替える
  const source = { width: 2, height: 1, data: Uint8Array.from([1, 1, 1, 1, 2, 2, 2, 2]) };
  const pixels = (raster: { data: Uint8Array }) => Array.from(raster.data.filter((_, index) => index % 4 === 0));

  it.each([
    [1, 2, 1, [1, 2]],
    [2, 2, 1, [2, 1]],
    [3, 2, 1, [2, 1]],
    [4, 2, 1, [1, 2]],
    [5, 1, 2, [1, 2]],
    [6, 1, 2, [1, 2]],
    [7, 1, 2, [2, 1]],
    [8, 1, 2, [2, 1]],
  ])('向き %i', (orientation, width, height, expected) => {
    const result = applyOrientation(source, orientation);
    expect({ width: result.width, height: result.height, pixels: pixels(result) }).toEqual({
      width,
      height,
      pixels: expected,
    });
  });
});

describe('downscale', () => {
  it('面積の平均で縮める', () => {
    const source = {
      width: 4,
      height: 2,
      data: Uint8Array.from([
        0, 0, 0, 255, 100, 100, 100, 255, 200, 0, 0, 255, 200, 0, 0, 255, 0, 0, 0, 255, 100, 100, 100, 255, 0, 0, 200,
        255, 0, 0, 200, 255,
      ]),
    };
    const result = downscale(source, 2);
    expect({ width: result.width, height: result.height }).toEqual({ width: 2, height: 1 });
    expect(Array.from(result.data)).toEqual([50, 50, 50, 255, 100, 0, 100, 255]);
  });

  it('上限以下なら縮めない', () => {
    const source = { width: 4, height: 2, data: new Uint8Array(32) };
    expect(downscale(source, 4)).toBe(source);
  });
});

describe('pixelBox', () => {
  it('画像の範囲に収め、少なくとも 1 画素にする', () => {
    expect(pixelBox({ x: 0.25, y: 0.5, width: 0.5, height: 0.5 }, 100, 40)).toEqual({
      left: 25,
      top: 20,
      width: 50,
      height: 20,
    });
    expect(pixelBox({ x: 0.999, y: 0.999, width: 0.0001, height: 0.0001 }, 10, 10)).toEqual({
      left: 9,
      top: 9,
      width: 1,
      height: 1,
    });
  });
});
