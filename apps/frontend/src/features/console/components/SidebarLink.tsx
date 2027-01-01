/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

import { cx } from '@/shared/lib/cx';

import { MENU_ROW, MENU_ROW_ACTIVE, menuRowLayout } from '../lib/menu-styles';
import { ActiveBar } from './ActiveBar';

type SidebarLinkProps = {
  /** 移る先のパス */
  href: string;
  /** メニューの名前 */
  label: string;
  /** アイコン */
  icon: LucideIcon;
  /** サイドバーを折りたたんでいるか */
  collapsed: boolean;
  /** いまの画面か */
  active: boolean;
};

/**
 * サイドバーの、子を持たないメニュー（ホーム・子が 1 つのメニュー）のコンポーネントです。
 *
 * @param props - パス・名前・アイコン・折りたたみ・いまの画面か
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SidebarLink({ href, label, icon: Icon, collapsed, active }: SidebarLinkProps) {
  return (
    <li>
      <Link
        href={href}
        title={collapsed ? label : undefined}
        aria-label={collapsed ? label : undefined}
        aria-current={active ? 'page' : undefined}
        className={cx(MENU_ROW, menuRowLayout(collapsed), active && MENU_ROW_ACTIVE)}
      >
        {active && <ActiveBar />}
        <Icon className="size-[30px] shrink-0" strokeWidth={2} />
        {!collapsed && <span className="truncate">{label}</span>}
      </Link>
    </li>
  );
}
