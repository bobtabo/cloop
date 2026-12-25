// AI 画像解析（#35「AI 画像解析」「AI 入出力制御」）。
// 登録しようとしている画像をまとめて AI に送り、写っている服を検出して属性を判定する。
// AI の応答はそのまま信じず、ここで形・区分値・矩形の範囲を確かめてから使う。

import { Category, Color, type CodeOf, Thickness } from '@cloop/shared';

import { InvalidAiOutputError } from '../error';

/** 1 回の解析で送る画像の上限（アップロードの 1 回の上限と揃える。#24）。 */
export const MAX_ANALYSIS_IMAGES = 10;

/** AI に送る画像の長辺の上限（画素）。送る量・トークン数・処理時間を抑える。値は実測して見直す（#35）。 */
export const ANALYSIS_PREVIEW_MAX_SIDE = 1536;

/** 矩形の座標の目盛り（画像の幅・高さを 1000 とした比率。AI はこの目盛りで返す）。 */
export const BOX_SCALE = 1000;

/** 切り出すときに、矩形の幅・高さに対して上下左右に足す余白の比率。 */
export const CROP_MARGIN_RATIO = 0.05;

/** 文字の項目の上限（OpenAPI の ItemAttributes と揃える）。 */
const MAX_LENGTH = { name: 100, pattern: 50, material: 100, size: 20, brand: 100 } as const;

/** 画像に対する比率の矩形（0〜1。左上が原点）。 */
export type RatioBox = { x: number; y: number; width: number; height: number };

/** 服が写っている場所（送った画像の番号と、その中の矩形）。 */
export type Appearance = { imageIndex: number; box: RatioBox };

/** AI が検出した服（検証済み）。 */
export type DetectedItem = {
  name: string;
  category: CodeOf<typeof Category>;
  color: CodeOf<typeof Color> | null;
  pattern: string | null;
  material: string | null;
  thickness: CodeOf<typeof Thickness> | null;
  size: string | null;
  brand: string | null;
  /** 写っている場所。先頭がいちばんよく写っている場所（代表）。 */
  appearances: Appearance[];
};

/** 解析の結果（確定前のため DB には保存しない。ジョブの結果として保持する）。 */
export type ItemAnalysisResult = {
  detectedItems: (Omit<DetectedItem, 'appearances'> & {
    /** 切り出した画像のキー（一時領域）。先頭が代表画像。 */
    imageKeys: string[];
  })[];
};

/** 解析のジョブに渡す値。 */
export type ItemAnalysisPayload = { imageKeys: string[] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** 空白を整え、空なら null にする。上限を超える任意の項目は、判定できなかったものとして null にする。 */
function optionalText(value: unknown, maxLength: number, field: string): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw new InvalidAiOutputError(`${field} が文字列ではありません`);
  const text = value.trim();
  return text === '' || text.length > maxLength ? null : text;
}

function optionalCode<Code extends string>(
  value: unknown,
  is: (value: unknown) => value is Code,
  field: string,
): Code | null {
  if (value === null || value === undefined) return null;
  if (!is(value)) throw new InvalidAiOutputError(`${field} が区分値にありません`);
  return value;
}

/** AI の矩形（[上, 左, 下, 右]。0〜1000）を比率の矩形にする。範囲の外・幅や高さの無い矩形は受け付けない。 */
function toRatioBox(value: unknown): RatioBox {
  if (
    !Array.isArray(value) ||
    value.length !== 4 ||
    !value.every((n): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= BOX_SCALE)
  ) {
    throw new InvalidAiOutputError('矩形が 0〜1000 の 4 つの数ではありません');
  }
  const [top, left, bottom, right] = value as [number, number, number, number];
  if (bottom <= top || right <= left) throw new InvalidAiOutputError('矩形の幅か高さがありません');
  return {
    x: left / BOX_SCALE,
    y: top / BOX_SCALE,
    width: (right - left) / BOX_SCALE,
    height: (bottom - top) / BOX_SCALE,
  };
}

function toAppearance(value: unknown, imageCount: number): Appearance {
  if (!isRecord(value)) throw new InvalidAiOutputError('写っている場所の形が違います');
  const { image } = value;
  if (typeof image !== 'number' || !Number.isInteger(image) || image < 0 || image >= imageCount) {
    throw new InvalidAiOutputError('画像の番号が送った画像を指していません');
  }
  return { imageIndex: image, box: toRatioBox(value.box_2d) };
}

function toDetectedItem(value: unknown, imageCount: number): DetectedItem {
  if (!isRecord(value)) throw new InvalidAiOutputError('検出した服の形が違います');
  // 必須の項目（アイテム名・カテゴリー）は、いちばん近いものを必ず返させている
  if (typeof value.name !== 'string' || value.name.trim() === '') {
    throw new InvalidAiOutputError('アイテム名がありません');
  }
  if (!Category.is(value.category)) throw new InvalidAiOutputError('カテゴリーが区分値にありません');
  if (!Array.isArray(value.appearances) || value.appearances.length === 0) {
    throw new InvalidAiOutputError('写っている場所がありません');
  }
  const appearances = value.appearances.map((appearance) => toAppearance(appearance, imageCount));
  const { best } = value;
  if (typeof best !== 'number' || !Number.isInteger(best) || best < 0 || best >= appearances.length) {
    throw new InvalidAiOutputError('代表の場所の番号が写っている場所を指していません');
  }
  return {
    // アイテム名は必須のため、上限を超えたら切り詰める
    name: value.name.trim().slice(0, MAX_LENGTH.name),
    category: value.category,
    color: optionalCode(value.color, Color.is, 'color'),
    pattern: optionalText(value.pattern, MAX_LENGTH.pattern, 'pattern'),
    material: optionalText(value.material, MAX_LENGTH.material, 'material'),
    thickness: optionalCode(value.thickness, Thickness.is, 'thickness'),
    size: optionalText(value.size, MAX_LENGTH.size, 'size'),
    brand: optionalText(value.brand, MAX_LENGTH.brand, 'brand'),
    // 代表を先頭にする
    appearances: [appearances[best]!, ...appearances.filter((_, index) => index !== best)],
  };
}

/**
 * AI の応答を確かめて、検出した服にする（#35「AI 入出力制御」）。
 * 形・区分値・必須・画像の番号・矩形の範囲を確かめ、違反は InvalidAiOutputError（一時的な失敗。再試行する）にする。
 * 検出 0 件は失敗ではなく、空の配列を返す。
 */
export function parseItemAnalysis(output: unknown, imageCount: number): DetectedItem[] {
  if (!isRecord(output) || !Array.isArray(output.items)) {
    throw new InvalidAiOutputError('応答に items の配列がありません');
  }
  return output.items.map((item) => toDetectedItem(item, imageCount));
}

/** 切り出す範囲。矩形の幅・高さに対して余白を足し、画像の範囲に収める。 */
export function cropBox(box: RatioBox, marginRatio: number = CROP_MARGIN_RATIO): RatioBox {
  const marginX = box.width * marginRatio;
  const marginY = box.height * marginRatio;
  const left = Math.max(0, box.x - marginX);
  const top = Math.max(0, box.y - marginY);
  const right = Math.min(1, box.x + box.width + marginX);
  const bottom = Math.min(1, box.y + box.height + marginY);
  return { x: left, y: top, width: right - left, height: bottom - top };
}
