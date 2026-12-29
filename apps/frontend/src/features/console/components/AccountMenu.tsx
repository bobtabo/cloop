/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { ChevronDown, LogOut } from 'lucide-react';

import { cx } from '@/shared/lib/cx';

import { useAccountMenu } from '../hooks/useAccountMenu';
import { Avatar } from './Avatar';

export type AccountMenuProps = {
  /** 管理者の名前 */
  name: string;
  /** アバター画像の URL（無ければ人の形のアイコン） */
  avatarUrl: string | null;
  /** ログアウトの処理 */
  onLogout: () => void;
};

/**
 * 右上のアカウントのメニューのコンポーネントです。
 * 押すと、アバター・名前・ログアウトを出します。
 *
 * @param props - 管理者の名前・アバター画像の URL・ログアウトの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function AccountMenu({ name, avatarUrl, onLogout }: AccountMenuProps) {
  const { open, toggle, close, containerRef } = useAccountMenu();
  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="アカウントメニュー"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className={cx(
          'flex items-center gap-6 rounded-full py-1.5 pr-3 pl-1.5 transition-colors hover:bg-primary-soft/60',
          open && 'bg-primary-soft/60',
        )}
      >
        <Avatar size={60} url={avatarUrl} />
        <span className="text-[22px] font-medium whitespace-nowrap">{name}</span>
        <ChevronDown
          className={cx('size-6 shrink-0 transition-transform duration-200', open && 'rotate-180')}
          strokeWidth={2.5}
        />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="アカウント"
          className="absolute top-full right-0 z-50 mt-2.5 w-72 rounded-2xl border border-border bg-surface p-2.5 shadow-soft"
        >
          <div className="flex flex-col items-center gap-4 px-3 pt-6 pb-5">
            <Avatar size={80} url={avatarUrl} />
            <p className="text-lg font-bold">{name}</p>
          </div>
          <div className="-mx-2.5 my-1 h-px bg-border" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onLogout();
            }}
            className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl text-[17px] font-medium transition-colors hover:bg-primary-soft"
          >
            <LogOut className="size-5" />
            ログアウト
          </button>
        </div>
      )}
    </div>
  );
}
