/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category, CodeOf, Color, Thickness } from '@cloop/shared';

/** 画像に対する比率の矩形（0〜1、左上が原点）。 */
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
  /**
   * 写っている場所。
   * 先頭がいちばんよく写っている場所（代表）。
   */
  appearances: Appearance[];
};

/** 解析の結果（確定前のため DB には保存しない、ジョブの結果として保持する）。 */
export type ItemAnalysisResult = {
  detectedItems: (Omit<DetectedItem, 'appearances'> & {
    /**
     * 切り出した画像のキー（一時領域）。
     * 先頭が代表画像。
     */
    imageKeys: string[];
  })[];
};

/** 解析のジョブに渡す値。 */
export type ItemAnalysisPayload = { imageKeys: string[] };
