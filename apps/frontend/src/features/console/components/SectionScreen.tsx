/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { MenuPage } from '../types/menu';

/**
 * 子のメニューの画面（いまは準備中）のコンポーネントです。
 *
 * @param props - 画面の見出し
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SectionScreen({ page }: { page: MenuPage }) {
  return (
    <>
      <p className="text-base font-medium text-text-muted">{page.group}</p>
      <h1 className="mt-3 text-[44px] leading-none font-bold tracking-wide">{page.title}</h1>
      <p className="mt-[70px] text-xl text-text-muted">このページは準備中です。</p>
    </>
  );
}
