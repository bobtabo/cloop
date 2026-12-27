/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { InvalidImageError } from '../../../src/domain/image/gateway/invalid-image-error';
import {
  orientationSegment,
  readExifOrientation,
  sanitizeJpeg,
} from '../../../src/infrastructure/image/jpeg-sanitizer';

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));
const segment = (marker: number, payload: number[]) => {
  const length = payload.length + 2;
  return [0xff, marker, length >> 8, length & 0xff, ...payload];
};

/** 向き（Orientation）と位置情報のようなデータを持つ EXIF（リトルエンディアン）。 */
const exif = (orientation: number) =>
  segment(0xe1, [
    ...ascii('Exif\0\0'),
    0x49,
    0x49,
    0x2a,
    0x00,
    0x08,
    0x00,
    0x00,
    0x00, // TIFF のヘッダー
    0x02,
    0x00, // 項目の数
    0x12,
    0x01,
    0x03,
    0x00,
    0x01,
    0x00,
    0x00,
    0x00,
    orientation,
    0x00,
    0x00,
    0x00, // Orientation
    0x25,
    0x88,
    0x04,
    0x00,
    0x01,
    0x00,
    0x00,
    0x00,
    0x00,
    0x00,
    0x00,
    0x00, // GPS の IFD
    0x00,
    0x00,
    0x00,
    0x00,
    ...ascii('GPS 35.6812N 139.7671E'),
  ]);

const jfif = segment(0xe0, [...ascii('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
const icc = segment(0xe2, [...ascii('ICC_PROFILE\0'), 1, 1, 0xaa, 0xbb]);
const mpf = segment(0xe2, [...ascii('MPF\0'), 0x11, 0x22]);
const xmp = segment(0xe1, [...ascii('http://ns.adobe.com/xap/1.0/\0'), ...ascii('<x:xmpmeta>location</x:xmpmeta>')]);
const iptc = segment(0xed, [...ascii('Photoshop 3.0\0'), 0x01]);
const comment = segment(0xfe, ascii('taken at home'));
const dqt = segment(0xdb, [0x00, ...Array<number>(64).fill(1)]);
const sof = segment(0xc0, [8, 0, 1, 0, 1, 1, 1, 0x11, 0]);
const dht = segment(0xc4, [0x00, ...Array<number>(16).fill(0)]);
const sos = segment(0xda, [1, 1, 0, 0, 63, 0]);
/** スキャンのデータ（0xFF00 と RST を含む）。 */
const scan = [0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56];
const eoi = [0xff, 0xd9];

const jpeg = (...parts: number[][]) => Uint8Array.from([0xff, 0xd8, ...parts.flat()]);
const has = (data: Uint8Array, text: string) => Buffer.from(data).includes(Buffer.from(text, 'latin1'));

describe('sanitizeJpeg', () => {
  const input = jpeg(jfif, exif(6), xmp, icc, mpf, iptc, comment, dqt, sof, dht, sos, scan, eoi, ascii('trailer'));

  it('EXIF・XMP・IPTC・コメント・MPF・後ろのデータを除き、画像のデータはそのまま残す', () => {
    const output = sanitizeJpeg(input);
    for (const text of ['GPS', 'location', 'Photoshop', 'taken at home', 'MPF', 'trailer']) {
      expect(has(output, text)).toBe(false);
    }
    const expected = jpeg(jfif, [...orientationSegment(6)], icc, dqt, sof, dht, sos, scan, eoi);
    expect([...output]).toEqual([...expected]);
  });

  it('向きは、向きだけを持つ最小の EXIF にして残す', () => {
    const output = sanitizeJpeg(input);
    const app1 = output.indexOf(0xe1, 2);
    expect(readExifOrientation(output, app1 + 3, output.length)).toBe(6);
  });

  it('向きが 1（そのまま）・無いときは EXIF を入れない', () => {
    expect([...sanitizeJpeg(jpeg(exif(1), dqt, sof, sos, scan, eoi))]).toEqual([...jpeg(dqt, sof, sos, scan, eoi)]);
    expect([...sanitizeJpeg(jpeg(dqt, sof, sos, scan, eoi))]).toEqual([...jpeg(dqt, sof, sos, scan, eoi)]);
  });

  it('APP0 が無いときは、SOI の直後に向きの EXIF を入れる', () => {
    expect([...sanitizeJpeg(jpeg(exif(8), dqt, sof, sos, scan, eoi))]).toEqual([
      ...jpeg([...orientationSegment(8)], dqt, sof, sos, scan, eoi),
    ]);
  });

  it('何度かけても結果は変わらない', () => {
    const once = sanitizeJpeg(input);
    expect([...sanitizeJpeg(once)]).toEqual([...once]);
  });

  it('スキャンの後ろのメタデータも除く（プログレッシブ JPEG の途中など）', () => {
    const output = sanitizeJpeg(jpeg(dqt, sof, sos, scan, comment, xmp, sos, scan, eoi));
    expect([...output]).toEqual([...jpeg(dqt, sof, sos, scan, sos, scan, eoi)]);
  });

  it('JFIF のサムネイル・JFXX（サムネイルの拡張）を除き、JFIF のヘッダーは残す', () => {
    const thumbnail = [...exif(6), ...ascii('GPS thumbnail')];
    const jfifWithThumbnail = segment(0xe0, [...ascii('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 2, 1, ...thumbnail, 0, 0]);
    const jfxx = segment(0xe0, [...ascii('JFXX\0'), 0x10, 0xff, 0xd8, ...exif(3), 0xff, 0xd9]);
    const output = sanitizeJpeg(jpeg(jfifWithThumbnail, jfxx, dqt, sof, sos, scan, eoi));
    expect(has(output, 'GPS')).toBe(false);
    expect([...output]).toEqual([...jpeg(jfif, dqt, sof, sos, scan, eoi)]);
  });

  it.each([
    ['JPEG でない（PNG）', Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
    ['空', new Uint8Array()],
    ['途中で切れている', jpeg(dqt, sof).subarray(0, 30)],
    ['画像のデータが無い', jpeg(jfif, eoi)],
    ['EOI が無い', jpeg(dqt, sof, sos, scan)],
    ['セグメントの長さが壊れている', Uint8Array.from([0xff, 0xd8, 0xff, 0xdb, 0xff, 0xff, 0x00])],
    [
      'フレーム・スキャンのヘッダーが空',
      Uint8Array.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x02, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]),
    ],
    ['大きさが 0', jpeg(dqt, segment(0xc0, [8, 0, 0, 0, 1, 1, 1, 0x11, 0]), sos, scan, eoi)],
    ['成分の数とヘッダーの長さが合わない', jpeg(dqt, segment(0xc0, [8, 0, 1, 0, 1, 3, 1, 0x11, 0]), sos, scan, eoi)],
    ['スキャンの成分がフレームにない', jpeg(dqt, sof, segment(0xda, [1, 2, 0, 0, 63, 0]), scan, eoi)],
    ['スキャンがフレームより前', jpeg(dqt, sos, scan, sof, eoi)],
    ['量子化テーブルが無い', jpeg(sof, sos, scan, eoi)],
    ['スキャンのデータが空', jpeg(dqt, sof, sos, eoi)],
  ])('受け付けない: %s', (_, data) => {
    expect(() => sanitizeJpeg(data)).toThrow(InvalidImageError);
  });
});
