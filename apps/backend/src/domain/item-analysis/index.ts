/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// AI 画像解析（#35「AI 画像解析」「AI 入出力制御」）。
// 登録しようとしている画像をまとめて AI に送り、写っている服を検出して属性を判定する。
// AI の応答はそのまま信じず、ここで形・区分値・矩形の範囲を確かめてから使う。

import { Category, Color, type CodeOf, Thickness } from '@cloop/shared';

import { InvalidAiOutputError } from '../../support/errors/invalid-ai-output-error';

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

/**
 * 値がオブジェクト（配列・null を除く）かを判定します。
 *
 * @param value - 値
 * @returns オブジェクトなら true
 */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * 任意の文字列の項目を整えます。
 *
 * 空白を整え、空なら null にします。上限を超える値は、判定できなかったものとして null にします。
 *
 * @param value - AI が返した値
 * @param maxLength - 文字数の上限
 * @param field - 項目の名前（エラーの位置）
 * @returns 整えた文字列。判定できなければ null
 * @throws InvalidAiOutputError 文字列でも null でもないとき
 */
function optionalText(value: unknown, maxLength: number, field: string): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw new InvalidAiOutputError(`${field} が文字列ではありません`);
  const text = value.trim();
  return text === '' || text.length > maxLength ? null : text;
}

/**
 * 任意の区分値の項目を確かめます。
 *
 * @param value - AI が返した値
 * @param is - 区分値かを判定する関数
 * @param field - 項目の名前（エラーの位置）
 * @returns 区分値。null なら null
 * @throws InvalidAiOutputError 区分値でも null でもないとき
 */
function optionalCode<Code extends string>(
  value: unknown,
  is: (value: unknown) => value is Code,
  field: string,
): Code | null {
  if (value === null || value === undefined) return null;
  if (!is(value)) throw new InvalidAiOutputError(`${field} が区分値にありません`);
  return value;
}

/**
 * AI の矩形（[上, 左, 下, 右]。0〜1000）を、比率の矩形にします。
 *
 * 範囲の外・幅や高さの無い矩形は受け付けません。
 *
 * @param value - AI が返した矩形
 * @returns 比率の矩形
 * @throws InvalidAiOutputError 矩形の形・範囲が違うとき
 */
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

/**
 * AI が返した、服が写っている画像と範囲を確かめます。
 *
 * @param value - AI が返した appearances の 1 件
 * @param imageCount - 送った画像の枚数
 * @returns 服が写っている画像の番号と範囲
 * @throws InvalidAiOutputError 形・画像の番号・矩形が違うとき
 */
function toAppearance(value: unknown, imageCount: number): Appearance {
  if (!isRecord(value)) throw new InvalidAiOutputError('写っている場所の形が違います');
  const { image } = value;
  if (typeof image !== 'number' || !Number.isInteger(image) || image < 0 || image >= imageCount) {
    throw new InvalidAiOutputError('画像の番号が送った画像を指していません');
  }
  return { imageIndex: image, box: toRatioBox(value.box_2d) };
}

/**
 * AI が返した服 1 着を確かめ、検出した服にします。
 *
 * @param value - AI が返した items の 1 件
 * @param imageCount - 送った画像の枚数
 * @returns 検出した服
 * @throws InvalidAiOutputError 形・区分値・必須の項目が違うとき
 */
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
 * AI の応答を確かめて、検出した服の一覧にします（#35「AI 入出力制御」）。
 *
 * 形・区分値・必須・画像の番号・矩形の範囲を確かめます。
 * 検出 0 件は失敗ではなく、空の配列を返します。
 *
 * @param output - AI の応答の JSON
 * @param imageCount - 送った画像の枚数
 * @returns 検出した服の一覧
 * @throws InvalidAiOutputError 応答が決めた形でないとき（一時的な失敗として再試行する）
 */
export function parseItemAnalysis(output: unknown, imageCount: number): DetectedItem[] {
  if (!isRecord(output) || !Array.isArray(output.items)) {
    throw new InvalidAiOutputError('応答に items の配列がありません');
  }
  return output.items.map((item) => toDetectedItem(item, imageCount));
}

/**
 * 切り出す範囲を求めます。
 *
 * 矩形の幅・高さに対して余白を足し、画像の範囲に収めます。
 *
 * @param box - 検出した服の矩形
 * @param marginRatio - 矩形の幅・高さに対する余白の比率
 * @returns 切り出す範囲
 */
export function cropBox(box: RatioBox, marginRatio: number = CROP_MARGIN_RATIO): RatioBox {
  const marginX = box.width * marginRatio;
  const marginY = box.height * marginRatio;
  const left = Math.max(0, box.x - marginX);
  const top = Math.max(0, box.y - marginY);
  const right = Math.min(1, box.x + box.width + marginX);
  const bottom = Math.min(1, box.y + box.height + marginY);
  return { x: left, y: top, width: right - left, height: bottom - top };
}
