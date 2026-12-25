import { type ImageSanitizer, InvalidImageError } from '../../application/port/image-storage';

/**
 * JPEG のメタデータを除く（#24「サーバーでも EXIF を除去して形式を揃える」）。
 * 画素のデータは作り直さず（劣化させず）、マーカーのセグメントを選んで残す。
 * - 残す: 画像の復元に要るセグメント（量子化・ハフマン・フレーム・スキャンなど）、APP0（JFIF）、APP2 の ICC プロファイル（色）、APP14（Adobe。色の変換）
 * - 除く: APP1（EXIF・XMP。位置情報・撮影機器など）、APP2 のほかのデータ（MPF の追加の画像など）、APP3〜13・15、コメント、画像の終わりの後ろのデータ
 * - EXIF の向き（Orientation）は、表示が回転しないよう、向きだけを持つ最小の EXIF にして残す
 * JPEG でない・壊れている画像は InvalidImageError を投げる。
 */
export class JpegSanitizer implements ImageSanitizer {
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

const isApp = (marker: number) => marker >= 0xe0 && marker <= 0xef;
/** 長さを持たないマーカー（SOI・EOI・RSTn・TEM）。 */
const isStandalone = (marker: number) =>
  marker === SOI || marker === EOI || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01;
/** フレームの始まり（SOF0〜15。DHT・JPG・DAC を除く）。 */
const isSof = (marker: number) =>
  marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

const startsWith = (data: Uint8Array, offset: number, text: string) => {
  for (let i = 0; i < text.length; i += 1) {
    if (data[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
};

/** 残すセグメントか。 */
function keepSegment(marker: number, data: Uint8Array, payloadStart: number): boolean {
  if (marker === COM) return false;
  if (!isApp(marker)) return true;
  if (marker === APP0) return startsWith(data, payloadStart, 'JFIF\0') || startsWith(data, payloadStart, 'JFXX\0');
  if (marker === APP2) return startsWith(data, payloadStart, 'ICC_PROFILE\0');
  if (marker === APP14) return startsWith(data, payloadStart, 'Adobe');
  return false;
}

/** EXIF（APP1 の中身）から向き（Orientation、1〜8）を読む。読めなければ null。 */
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

/** 向きだけを持つ最小の EXIF のセグメント（APP1）。 */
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

/** エントロピー符号化されたデータ（スキャン）の終わり（次のマーカーの位置）を探す。 */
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

export function sanitizeJpeg(data: Uint8Array): Uint8Array {
  if (data.length < 4 || data[0] !== 0xff || data[1] !== SOI) {
    throw new InvalidImageError('JPEG ではありません');
  }
  const parts: Uint8Array[] = [data.subarray(0, 2)];
  let orientation: number | null = null;
  let hasFrame = false;
  let hasScan = false;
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
    if (keepSegment(marker, data, payloadStart)) {
      parts.push(data.subarray(segmentStart, end));
      if (marker === APP0 && parts.length === 2) insertAt = 2;
    }
    if (isSof(marker)) hasFrame = true;
    pos = end;

    if (marker === SOS) {
      hasScan = true;
      const dataEnd = scanEnd(data, pos);
      parts.push(data.subarray(pos, dataEnd));
      pos = dataEnd;
    }
  }

  if (!hasFrame || !hasScan) {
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
