/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { BellRing, PanelLeft } from 'lucide-react';
import Link from 'next/link';

import { Logo } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { HOME_PATH } from '../lib/menu';
import { AccountMenu, type AccountMenuProps } from './AccountMenu';
import { EnvironmentBadge } from './EnvironmentBadge';

type ConsoleHeaderProps = {
  /** サイドバーを折りたたんでいるか */
  collapsed: boolean;
  /** サイドバーを折りたたむ・広げる処理 */
  onToggle: () => void;
  /** ログイン中の管理者とログアウトの処理 */
  account: AccountMenuProps;
  /** 利用申請中のアカウントの件数（Administrator だけ、どの画面でも分かるよう、名前の横に出す） */
  pendingCount: number;
};

/**
 * 管理サイトの上部（横長のロゴ・サイドバーの開閉・環境・アカウントのメニュー）のコンポーネントです。
 *
 * @param props - サイドバーを折りたたんでいるか・開閉の処理・ログイン中の管理者・利用申請の件数
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ConsoleHeader({ collapsed, onToggle, account, pendingCount }: ConsoleHeaderProps) {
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
      <div className="flex min-w-0 flex-1 items-center pl-6">
        <EnvironmentBadge />
      </div>
      <div className="flex items-center gap-4 pr-6">
        {pendingCount > 0 && (
          <Link
            href="/approvals"
            className="flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-sm font-bold text-amber-800 transition-colors hover:bg-amber-100"
          >
            <BellRing className="size-4" aria-hidden />
            利用申請が {pendingCount} 件あります
          </Link>
        )}
        <AccountMenu {...account} />
      </div>
    </header>
  );
}
