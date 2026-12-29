/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';

import { cx } from '@/shared/lib/cx';

import { MENU_ROW, MENU_ROW_ACTIVE, menuRowLayout } from '../lib/menu-styles';
import type { MenuGroup } from '../types/menu';
import { ActiveBar } from './ActiveBar';

type SidebarGroupProps = {
  /** 親のメニュー */
  group: MenuGroup;
  /** サイドバーを折りたたんでいるか */
  collapsed: boolean;
  /** 子のメニューを開いているか */
  open: boolean;
  /** いまの画面を持つ親のメニューか */
  holdsActive: boolean;
  /** いまの画面のパス */
  pathname: string;
  /** 親のメニューを押したときの処理 */
  onSelect: () => void;
};

/**
 * サイドバーの親のメニューと、開いたときに出す子のメニューのコンポーネントです。
 * 閉じているときは、いまの画面を持つ親のメニューを目立たせます。
 *
 * @param props - 親のメニュー・開閉の状態・いまの画面・押したときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SidebarGroup({ group, collapsed, open, holdsActive, pathname, onSelect }: SidebarGroupProps) {
  const Icon = group.icon;
  const panelId = `menu-panel-${group.id}`;
  const highlighted = !open && holdsActive;
  return (
    <li>
      <button
        type="button"
        title={collapsed ? group.label : undefined}
        aria-label={group.label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onSelect}
        className={cx(MENU_ROW, menuRowLayout(collapsed), highlighted && MENU_ROW_ACTIVE)}
      >
        {highlighted && <ActiveBar />}
        <Icon className="size-[30px] shrink-0" strokeWidth={2} />
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 truncate text-left">{group.label}</span>
            <ChevronRight
              className={cx('size-6 shrink-0 transition-transform duration-200', open && 'rotate-90')}
              strokeWidth={2.5}
            />
          </>
        )}
      </button>
      <div
        id={panelId}
        inert={!open}
        className={cx(
          'grid transition-[grid-template-rows,visibility] duration-200 ease-out',
          open ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]',
        )}
      >
        <div className="overflow-hidden">
          <ul className="my-1 ml-[41px] flex flex-col gap-1 border-l-2 border-border pl-4">
            {group.children.map((child) => {
              const active = pathname === `/${child.slug}`;
              return (
                <li key={child.slug}>
                  <Link
                    href={`/${child.slug}`}
                    aria-current={active ? 'page' : undefined}
                    className={cx(
                      'flex h-[43px] items-center truncate rounded-lg px-5 text-lg font-medium transition-colors hover:bg-primary-soft/60',
                      active && 'bg-primary-soft font-bold text-primary hover:bg-primary-soft',
                    )}
                  >
                    {child.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </li>
  );
}
