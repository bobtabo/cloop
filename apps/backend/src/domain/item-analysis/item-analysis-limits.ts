/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** 1 回の解析で送る画像の上限（アップロードの 1 回の上限と揃える、#24）。 */
export const MAX_ANALYSIS_IMAGES = 10;

/**
 * AI に送る画像の長辺の上限（画素）。
 * 送る量・トークン数・処理時間を抑える。
 * 値は実測して見直す（#35）。
 */
export const ANALYSIS_PREVIEW_MAX_SIDE = 1536;

/** 矩形の座標の目盛り（画像の幅・高さを 1000 とした比率、AI はこの目盛りで返す）。 */
export const BOX_SCALE = 1000;

/** 切り出すときに、矩形の幅・高さに対して上下左右に足す余白の比率。 */
export const CROP_MARGIN_RATIO = 0.05;
