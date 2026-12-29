/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import Link from 'next/link';

import { cx } from '@/shared/lib/cx';

import { useMenuAccordion } from '../hooks/useMenuAccordion';
import { HOME_ITEM, HOME_PATH } from '../lib/menu';
import { MENU_ROW, MENU_ROW_ACTIVE, menuRowLayout } from '../lib/menu-styles';
import type { MenuGroup } from '../types/menu';
import { ActiveBar } from './ActiveBar';
import { SidebarGroup } from './SidebarGroup';

type ConsoleSidebarProps = {
  /** 権限で使える親のメニュー */
  groups: readonly MenuGroup[];
  /** 折りたたんでいるか */
  collapsed: boolean;
  /** 広げる処理 */
  onExpand: () => void;
};

/**
 * 管理サイトのサイドバー（ホーム・親のメニュー・コピーライト）のコンポーネントです。
 * 折りたたむと、アイコンだけを出します。
 *
 * @param props - 権限で使える親のメニュー・折りたたんでいるか・広げる処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ConsoleSidebar({ groups, collapsed, onExpand }: ConsoleSidebarProps) {
  const menu = useMenuAccordion(collapsed, onExpand);
  const HomeIcon = HOME_ITEM.icon;
  const homeActive = menu.pathname === HOME_PATH;
  return (
    <aside
      className={cx(
        'flex shrink-0 flex-col border-r border-border bg-background transition-[width] duration-200 ease-out',
        collapsed ? 'w-[86px]' : 'w-[293px]',
      )}
    >
      <nav aria-label="メインメニュー" className="flex-1 overflow-x-hidden overflow-y-auto px-[13px] pt-[42px]">
        <ul className="flex flex-col gap-[11px]">
          <li>
            <Link
              href={HOME_PATH}
              title={collapsed ? HOME_ITEM.label : undefined}
              aria-current={homeActive ? 'page' : undefined}
              className={cx(MENU_ROW, menuRowLayout(collapsed), homeActive && MENU_ROW_ACTIVE)}
            >
              {homeActive && <ActiveBar />}
              <HomeIcon className="size-[30px] shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">{HOME_ITEM.label}</span>}
            </Link>
          </li>
          {groups.map((group) => (
            <SidebarGroup
              key={group.id}
              group={group}
              collapsed={collapsed}
              open={menu.openGroupId === group.id}
              holdsActive={menu.activeGroupId === group.id}
              pathname={menu.pathname}
              onSelect={() => menu.select(group.id)}
            />
          ))}
        </ul>
      </nav>
      <footer className={cx('pb-9 text-[17px] whitespace-nowrap text-text-muted', collapsed ? 'text-center' : 'px-9')}>
        {collapsed ? <span title="© 2026 cloop">©</span> : '© 2026 cloop'}
      </footer>
    </aside>
  );
}
