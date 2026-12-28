/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

export type Tab = { href: string; title: string; icon: IconName; filledWhenActive?: boolean };

/** メインメニュー（スマホアプリの下部のタブと同じ並び）。 */
export const tabs: readonly Tab[] = [
  { href: '/home', title: 'ホーム', icon: 'home', filledWhenActive: true },
  { href: '/closet', title: 'クローゼット', icon: 'closet' },
  { href: '/history', title: '着用履歴', icon: 'history' },
  { href: '/mypage', title: 'マイページ', icon: 'profile', filledWhenActive: true },
];

/**
 * パスが、タブの画面（またはその下の画面）かを判定します。
 *
 * @param pathname - いまのパス
 * @param href - タブのパス
 * @returns タブの画面なら true
 */
const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/**
 * 画面の下に固定するナビゲーションのコンポーネントです。
 * 今いるタブを、色・塗り・太さと aria-current で示します。
 *
 * @returns 描画する要素
 */
export function TabBar() {
  const pathname = usePathname() ?? '';
  return (
    <nav
      aria-label="メインメニュー"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-app">
        {tabs.map((tab) => {
          const active = isActive(pathname, tab.href);
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'flex min-h-14 flex-col items-center justify-center gap-0.5 pt-1.5 pb-1 text-sm',
                  active ? 'font-extrabold text-primary' : 'font-semibold text-text',
                )}
              >
                <Icon name={tab.icon} size={26} fill={active && tab.filledWhenActive ? 'currentColor' : undefined} />
                {tab.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
