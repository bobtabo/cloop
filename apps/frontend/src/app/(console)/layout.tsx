/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { ConsoleLayout } from '@/features/console';

export const metadata: Metadata = {
  // 管理サイトのため、検索エンジンに載せない
  robots: { index: false, follow: false },
};

/**
 * ログインしたあとの画面のレイアウトです。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function Layout({ children }: { children: ReactNode }) {
  return <ConsoleLayout>{children}</ConsoleLayout>;
}
