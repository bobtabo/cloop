/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ImageSanitizer } from '../../domain/image/gateway/image-sanitizer';
import { InvalidImageError } from '../../domain/image/gateway/invalid-image-error';

/**
 * JPEG のメタデータを除くクラスです（#24「サーバーでも EXIF を除去して形式を揃える」）。
 * 画素のデータは作り直さず（劣化させず）、マーカーのセグメントを選んで残します。
 * - 残す：画像の復元に要るセグメント（量子化・ハフマン・フレーム・スキャンなど）、APP0（JFIF のヘッダーだけ）、APP2 の ICC プロファイル（色）、APP14（Adobe、色の変換）
 * - 除く：APP1（EXIF・XMP、位置情報・撮影機器など）、JFIF・JFXX のサムネイル、APP2 のほかのデータ（MPF の追加の画像など）、APP3〜13・15、コメント、画像の終わりの後ろのデータ
 * - フレーム・スキャンのヘッダーの中身（大きさ・成分の数・長さ）を確かめます。
 *   画素を復元するところまでは確かめません
 * - EXIF の向き（Orientation）は、表示が回転しないよう、向きだけを持つ最小の EXIF にして残します
 * JPEG でない・壊れている画像は InvalidImageError を投げます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class JpegSanitizer implements ImageSanitizer {
  /**
   * {@inheritDoc ImageSanitizer.sanitize}
   */
  sanitize(image: Uint8Array): Uint8Array {
    return sanitizeJpeg(image);
  }
}

const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;
const APP0 = 0xe0;
const APP1 = 0xe1;
const APP2 = 0xe2;
const APP14 = 0xee;
const COM = 0xfe;

/**
 * マーカーが APPn（APP0〜15）かを判定します。
 *
 * @param marker - マーカー
 * @returns APPn なら true
 */
const isApp = (marker: number) => marker >= 0xe0 && marker <= 0xef;
/**
 * 長さを持たないマーカー（SOI・EOI・RSTn・TEM）かを判定します。
 *
 * @param marker - マーカー
 * @returns 長さを持たないマーカーなら true
 */
const isStandalone = (marker: number) =>
  marker === SOI || marker === EOI || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01;
/**
 * フレームの始まり（SOF0〜15、DHT・JPG・DAC を除く）かを判定します。
 *
 * @param marker - マーカー
 * @returns フレームの始まりなら true
 */
const isSof = (marker: number) =>
  marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

/**
 * バイト列の指定した位置が、文字列で始まるかを判定します。
 *
 * @param data - バイト列
 * @param offset - 調べる位置
 * @param text - 文字列
 * @returns 始まれば true
 */
const startsWith = (data: Uint8Array, offset: number, text: string) => {
  for (let i = 0; i < text.length; i += 1) {
    if (data[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
};

/** JFIF のヘッダー（識別子 5・版 2・単位 1・密度 4・サムネイルの大きさ 2 バイト）。 */
const JFIF_HEADER_LENGTH = 14;

/**
 * 残すセグメントを返します。
 * JFIF はヘッダーだけを残し、サムネイルを除きます（サムネイルの大きさを 0 にします）。
 * JFXX（サムネイルの拡張）は除きます。
 *
 * @param marker - マーカー
 * @param data - JPEG のバイト列
 * @param segmentStart - セグメントの始まり
 * @param end - セグメントの終わり
 * @returns 残すセグメント。
 * 除くなら null
 */
function keptSegment(marker: number, data: Uint8Array, segmentStart: number, end: number): Uint8Array | null {
  const payloadStart = segmentStart + 4;
  if (marker === COM) return null;
  if (!isApp(marker)) return data.subarray(segmentStart, end);
  if (marker === APP0) {
    if (!startsWith(data, payloadStart, 'JFIF\0') || end - payloadStart < JFIF_HEADER_LENGTH) return null;
    const segment = Uint8Array.from(data.subarray(segmentStart, payloadStart + JFIF_HEADER_LENGTH));
    segment[2] = 0;
    segment[3] = JFIF_HEADER_LENGTH + 2;
    segment[4 + 12] = 0; // サムネイルの幅
    segment[4 + 13] = 0; // サムネイルの高さ
    return segment;
  }
  if (marker === APP2 && startsWith(data, payloadStart, 'ICC_PROFILE\0')) return data.subarray(segmentStart, end);
  if (marker === APP14 && startsWith(data, payloadStart, 'Adobe')) return data.subarray(segmentStart, end);
  return null;
}

/**
 * フレームのヘッダー（SOF）を確かめ、成分の ID を返します。
 *
 * @param data - JPEG のバイト列
 * @param payloadStart - ヘッダーの始まり
 * @param end - ヘッダーの終わり
 * @returns 成分の ID の一覧
 * @throws InvalidImageError ヘッダーが壊れているとき
 */
function readFrame(data: Uint8Array, payloadStart: number, end: number): Set<number> {
  const length = end - payloadStart;
  if (length < 6) throw new InvalidImageError('JPEG のフレームのヘッダーが壊れています');
  const height = (data[payloadStart + 1]! << 8) | data[payloadStart + 2]!;
  const width = (data[payloadStart + 3]! << 8) | data[payloadStart + 4]!;
  const components = data[payloadStart + 5]!;
  // 高さ 0（DNL で後から決める）は使われないため受け付けない
  if (height === 0 || width === 0 || components < 1 || components > 4 || length !== 6 + components * 3) {
    throw new InvalidImageError('JPEG のフレームのヘッダーが壊れています');
  }
  const ids = new Set<number>();
  for (let i = 0; i < components; i += 1) ids.add(data[payloadStart + 6 + i * 3]!);
  return ids;
}

/**
 * スキャンのヘッダー（SOS）を確かめます。
 * 成分はフレームのものに限ります。
 *
 * @param data - JPEG のバイト列
 * @param payloadStart - ヘッダーの始まり
 * @param end - ヘッダーの終わり
 * @param frame - フレームの成分の ID（フレームが無ければ null）
 * @throws InvalidImageError ヘッダーが壊れている・フレームの前のスキャンのとき
 */
function checkScan(data: Uint8Array, payloadStart: number, end: number, frame: Set<number> | null): void {
  const length = end - payloadStart;
  const components = data[payloadStart] ?? 0;
  if (!frame || components < 1 || components > 4 || length !== 1 + components * 2 + 3) {
    throw new InvalidImageError('JPEG のスキャンのヘッダーが壊れています');
  }
  for (let i = 0; i < components; i += 1) {
    if (!frame.has(data[payloadStart + 1 + i * 2]!)) {
      throw new InvalidImageError('JPEG のスキャンの成分がフレームにありません');
    }
  }
}

/**
 * EXIF（APP1 の中身）から、向き（Orientation、1〜8）を読みます。
 *
 * @param data - JPEG のバイト列
 * @param start - EXIF の始まり
 * @param end - EXIF の終わり
 * @returns 向き。
 * 読めなければ null
 */
export function readExifOrientation(data: Uint8Array, start: number, end: number): number | null {
  if (!startsWith(data, start, 'Exif\0\0')) return null;
  const tiff = start + 6;
  if (tiff + 8 > end) return null;
  const little = data[tiff] === 0x49 && data[tiff + 1] === 0x49;
  const big = data[tiff] === 0x4d && data[tiff + 1] === 0x4d;
  if (!little && !big) return null;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const u16 = (offset: number) => view.getUint16(offset, little);
  const u32 = (offset: number) => view.getUint32(offset, little);
  if (u16(tiff + 2) !== 42) return null;
  const ifd = tiff + u32(tiff + 4);
  if (ifd + 2 > end) return null;
  const count = u16(ifd);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > end) return null;
    // 0x0112: Orientation（型は SHORT、個数は 1）
    if (u16(entry) === 0x0112 && u16(entry + 2) === 3) {
      const value = u16(entry + 8);
      return value >= 1 && value <= 8 ? value : null;
    }
  }
  return null;
}

/**
 * 向きだけを持つ最小の EXIF のセグメント（APP1）を作ります。
 *
 * @param orientation - 向き（1〜8）
 * @returns APP1 のセグメント
 */
export function orientationSegment(orientation: number): Uint8Array {
  // prettier-ignore
  const payload = [
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // "Exif\0\0"
    0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, // TIFF のヘッダー（ビッグエンディアン）と IFD0 の位置
    0x00, 0x01, // IFD0 の項目の数
    0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00, // Orientation
    0x00, 0x00, 0x00, 0x00, // 次の IFD は無い
  ];
  const length = payload.length + 2;
  return Uint8Array.from([0xff, APP1, length >> 8, length & 0xff, ...payload]);
}

/**
 * エントロピー符号化されたデータ（スキャン）の終わり（次のマーカーの位置）を探します。
 *
 * @param data - JPEG のバイト列
 * @param start - スキャンのデータの始まり
 * @returns 次のマーカーの位置
 */
function scanEnd(data: Uint8Array, start: number): number {
  let i = start;
  while (i < data.length - 1) {
    if (data[i] === 0xff) {
      const next = data[i + 1]!;
      // 0xFF00 はデータの 0xFF、RSTn はスキャンの途中の区切り、0xFF の連続は詰め物
      if (next === 0x00 || (next >= 0xd0 && next <= 0xd7) || next === 0xff) {
        i += next === 0xff ? 1 : 2;
        continue;
      }
      return i;
    }
    i += 1;
  }
  throw new InvalidImageError('画像の終わり（EOI）がありません');
}

/**
 * JPEG のメタデータを除きます（JpegSanitizer の本体）。
 *
 * @param data - JPEG のバイト列
 * @returns メタデータを除いた JPEG
 * @throws InvalidImageError JPEG でない・壊れているとき
 */
export function sanitizeJpeg(data: Uint8Array): Uint8Array {
  if (data.length < 4 || data[0] !== 0xff || data[1] !== SOI) {
    throw new InvalidImageError('JPEG ではありません');
  }
  const parts: Uint8Array[] = [data.subarray(0, 2)];
  let orientation: number | null = null;
  let frame: Set<number> | null = null;
  let hasQuantization = false;
  let hasScanData = false;
  let insertAt = 1; // 向きの EXIF を入れる位置（SOI と APP0 の後ろ）
  let pos = 2;

  for (;;) {
    if (pos >= data.length || data[pos] !== 0xff) {
      throw new InvalidImageError('JPEG のマーカーが読めません');
    }
    while (data[pos] === 0xff) pos += 1; // 詰め物の 0xFF
    const marker = data[pos];
    if (marker === undefined) throw new InvalidImageError('JPEG が途中で切れています');
    const segmentStart = pos - 1;
    pos += 1;
    if (marker === EOI) {
      parts.push(Uint8Array.of(0xff, EOI)); // 後ろのデータは除く
      break;
    }
    if (isStandalone(marker)) {
      parts.push(data.subarray(segmentStart, pos));
      continue;
    }
    if (pos + 2 > data.length) throw new InvalidImageError('JPEG が途中で切れています');
    const length = (data[pos]! << 8) | data[pos + 1]!;
    const end = pos + length;
    if (length < 2 || end > data.length) throw new InvalidImageError('JPEG のセグメントが壊れています');
    const payloadStart = pos + 2;

    if (marker === APP1 && orientation === null) {
      orientation = readExifOrientation(data, payloadStart, end);
    }
    if (isSof(marker)) {
      if (frame) throw new InvalidImageError('JPEG のフレームが複数あります');
      frame = readFrame(data, payloadStart, end);
    }
    if (marker === 0xdb) hasQuantization = true;
    if (marker === SOS) checkScan(data, payloadStart, end, frame);

    const kept = keptSegment(marker, data, segmentStart, end);
    if (kept) {
      parts.push(kept);
      if (marker === APP0 && parts.length === 2) insertAt = 2;
    }
    pos = end;

    if (marker === SOS) {
      const dataEnd = scanEnd(data, pos);
      if (dataEnd > pos) hasScanData = true;
      parts.push(data.subarray(pos, dataEnd));
      pos = dataEnd;
    }
  }

  if (!frame || !hasQuantization || !hasScanData) {
    throw new InvalidImageError('JPEG の画像のデータがありません');
  }
  if (orientation !== null && orientation !== 1) {
    parts.splice(insertAt, 0, orientationSegment(orientation));
  }
  const output = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}
