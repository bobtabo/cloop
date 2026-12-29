/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { ChevronDown, LogOut } from 'lucide-react';
import Link from 'next/link';

import { cx } from '@/shared/lib/cx';

import { useAccountMenu } from '../hooks/useAccountMenu';
import { Avatar } from './Avatar';

/** 管理者の名前（いまは認証につながないため、決まった名前を出す）。 */
const ADMIN_NAME = '管理者';

/**
 * 右上のアカウントのメニューのコンポーネントです。
 * 押すと、アバター・名前・ログアウトを出し、ログアウトでログインの画面へ戻ります。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function AccountMenu() {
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
        <Avatar size={60} />
        <span className="text-[22px] font-medium whitespace-nowrap">{ADMIN_NAME}</span>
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
            <Avatar size={80} />
            <p className="text-lg font-bold">{ADMIN_NAME}</p>
          </div>
          <div className="-mx-2.5 my-1 h-px bg-border" />
          <Link
            href="/"
            role="menuitem"
            onClick={close}
            className="flex h-12 items-center justify-center gap-2.5 rounded-xl text-[17px] font-medium transition-colors hover:bg-primary-soft"
          >
            <LogOut className="size-5" />
            ログアウト
          </Link>
        </div>
      )}
    </div>
  );
}
