/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * cloop の横長のロゴ（エンブレムと文字）のコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function Logo() {
  return (
    // 静的エクスポートのため、Next.js の画像の最適化は使わない
    <img src="/brand/logo.png" alt="cloop" height={40} draggable={false} className="h-[40px] w-auto select-none" />
  );
}
