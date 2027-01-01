/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { cx } from '@/shared/lib/cx';

import { useMenuAccordion } from '../hooks/useMenuAccordion';
import { directPathOf, HOME_ITEM, HOME_PATH } from '../lib/menu';
import type { MenuGroup } from '../types/menu';
import { SidebarGroup } from './SidebarGroup';
import { SidebarLink } from './SidebarLink';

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
  return (
    <aside
      className={cx(
        'flex shrink-0 flex-col border-r border-border bg-background transition-[width] duration-200 ease-out',
        collapsed ? 'w-[86px]' : 'w-[293px]',
      )}
    >
      <nav aria-label="メインメニュー" className="flex-1 overflow-x-hidden overflow-y-auto px-[13px] pt-[42px]">
        <ul className="flex flex-col gap-[11px]">
          <SidebarLink
            href={HOME_PATH}
            label={HOME_ITEM.label}
            icon={HOME_ITEM.icon}
            collapsed={collapsed}
            active={menu.pathname === HOME_PATH}
          />
          {groups.map((group) => {
            // 子が 1 つのメニューは、開かずにその画面へ直接移る
            const direct = directPathOf(group);
            return direct ? (
              <SidebarLink
                key={group.id}
                href={direct}
                label={group.label}
                icon={group.icon}
                collapsed={collapsed}
                active={menu.activeGroupId === group.id}
              />
            ) : (
              <SidebarGroup
                key={group.id}
                group={group}
                collapsed={collapsed}
                open={menu.openGroupId === group.id}
                holdsActive={menu.activeGroupId === group.id}
                pathname={menu.pathname}
                onSelect={() => menu.select(group.id)}
              />
            );
          })}
        </ul>
      </nav>
      <footer className={cx('pb-9 text-[17px] whitespace-nowrap text-text-muted', collapsed ? 'text-center' : 'px-9')}>
        {collapsed ? <span title="© 2026 cloop">©</span> : '© 2026 cloop'}
      </footer>
    </aside>
  );
}
