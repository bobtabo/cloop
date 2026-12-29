/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { ReactNode } from 'react';

import { useSidebar } from '../hooks/useSidebar';
import { ConsoleHeader } from './ConsoleHeader';
import { ConsoleSidebar } from './ConsoleSidebar';

/**
 * ログインしたあとの画面の枠（上部・サイドバー・中身）のコンポーネントです。
 * 画面を移っても、サイドバーの開閉を保ちます。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ConsoleLayout({ children }: { children: ReactNode }) {
  const sidebar = useSidebar();
  return (
    <div className="flex h-dvh min-w-[1024px] flex-col">
      <ConsoleHeader collapsed={sidebar.collapsed} onToggle={sidebar.toggle} />
      <div className="flex min-h-0 flex-1">
        <ConsoleSidebar collapsed={sidebar.collapsed} onExpand={sidebar.expand} />
        <main className="min-w-0 flex-1 overflow-y-auto px-[47px] py-[50px]">{children}</main>
      </div>
    </div>
  );
}
