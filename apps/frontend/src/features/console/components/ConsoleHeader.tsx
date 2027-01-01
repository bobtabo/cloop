/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PanelLeft } from 'lucide-react';
import Link from 'next/link';

import { Logo, StatusBadge } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { HOME_PATH } from '../lib/menu';
import { AccountMenu, type AccountMenuProps } from './AccountMenu';

type ConsoleHeaderProps = {
  /** サイドバーを折りたたんでいるか */
  collapsed: boolean;
  /** サイドバーを折りたたむ・広げる処理 */
  onToggle: () => void;
  /** ログイン中の管理者とログアウトの処理 */
  account: AccountMenuProps;
  /** 利用申請中か（どの画面でも分かるよう、名前の横に出す） */
  pending: boolean;
};

/**
 * 管理サイトの上部（横長のロゴ・サイドバーの開閉・アカウントのメニュー）のコンポーネントです。
 *
 * @param props - サイドバーを折りたたんでいるか・開閉の処理・ログイン中の管理者・利用申請中か
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ConsoleHeader({ collapsed, onToggle, account, pending }: ConsoleHeaderProps) {
  return (
    <header className="flex h-[72px] shrink-0 items-stretch justify-between border-b border-border">
      <div
        className={cx(
          'flex w-[256px] shrink-0 items-center gap-7 border-r pl-9 transition-colors duration-200',
          collapsed ? 'border-transparent' : 'border-border',
        )}
      >
        <Link href={HOME_PATH} className="rounded-md">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? 'サイドバーを開く' : 'サイドバーを閉じる'}
          aria-pressed={collapsed}
          className="flex size-12 items-center justify-center rounded-lg transition-colors hover:bg-primary-soft/60"
        >
          <PanelLeft className="size-8" strokeWidth={1.5} />
        </button>
      </div>
      <div className="flex items-center gap-4 pr-6">
        {pending && <StatusBadge tone="amber">利用申請中</StatusBadge>}
        <AccountMenu {...account} />
      </div>
    </header>
  );
}
