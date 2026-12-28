/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';

import { cx } from '../lib/cx';
import { OfflineBanner } from './OfflineBanner';
import { TabBar } from './TabBar';

type AppShellProps = {
  children: ReactNode;
  /** 下部のナビゲーションを出す（ログイン後のタブの画面） */
  tabs?: boolean;
};

/**
 * 画面の土台のコンポーネントです（#41）。
 * 1 カラムで、PC の広い画面では中央に最大幅を設けます。
 * 通信が切れたら、上に「オフラインです」を出します。
 *
 * @param props - 中に表示する画面・タブを出すか
 * @returns 描画する要素
 */
export function AppShell({ children, tabs }: AppShellProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="sticky top-0 z-40">
        <OfflineBanner />
      </div>
      <main className={cx('mx-auto w-full max-w-app flex-1 px-4 pt-4', tabs ? 'pb-24' : 'pb-6')}>{children}</main>
      {tabs && <TabBar />}
    </div>
  );
}

/**
 * 画面の見出しのコンポーネントです。
 *
 * @param props - 見出しの文言
 * @returns 描画する要素
 */
export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="mb-4 text-title font-extrabold">{children}</h1>;
}
