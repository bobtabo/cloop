/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { CROP_MARGIN_RATIO } from './item-analysis-limits';
import type { RatioBox } from './item-analysis-result';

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
