/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { cx } from '../lib/cx';

type EmblemProps = {
  /** 高さ（px、幅は画像の縦横の比に合わせる） */
  size: number;
  /** 見た目を足すクラス */
  className?: string;
};

/**
 * cloop の C のエンブレムのコンポーネントです。
 *
 * @param props - 大きさ・見た目を足すクラス
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function Emblem({ size, className }: EmblemProps) {
  return (
    // 静的エクスポートのため、Next.js の画像の最適化は使わない
    <img
      src="/brand/emblem.png"
      alt=""
      height={size}
      draggable={false}
      style={{ height: size }}
      className={cx('w-auto shrink-0 select-none', className)}
    />
  );
}
