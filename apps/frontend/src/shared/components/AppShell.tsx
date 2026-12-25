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
 * 画面の土台（#41）。1 カラムで、PC の広い画面では中央に最大幅を設ける。
 * 通信が切れたら上に「オフラインです」を出す。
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

/** 画面の見出し。 */
export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="mb-4 text-title font-extrabold">{children}</h1>;
}
