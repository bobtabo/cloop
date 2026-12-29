/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Home, Layers, Settings, Users } from 'lucide-react';

import type { MenuGroup, MenuPage } from '../types/menu';

/** ホームのパス。 */
export const HOME_PATH = '/home';

/** サイドバーのホームの項目。 */
export const HOME_ITEM = { label: 'ホーム', icon: Home } as const;

/** サイドバーの親のメニューと、その子のメニュー（メニュー・画面のパス・見出しのもとにする）。 */
export const MENU_GROUPS: readonly MenuGroup[] = [
  {
    id: 'users',
    label: 'ユーザー管理',
    icon: Users,
    children: [
      { slug: 'users', label: 'ユーザー一覧' },
      { slug: 'admins', label: '管理者一覧' },
    ],
  },
  {
    id: 'masters',
    label: 'マスター管理',
    icon: Layers,
    children: [
      { slug: 'categories', label: 'カテゴリ一覧' },
      { slug: 'brands', label: 'ブランド一覧' },
    ],
  },
  {
    id: 'system',
    label: 'システム管理',
    icon: Settings,
    children: [
      { slug: 'announcements', label: 'お知らせ管理' },
      { slug: 'settings', label: 'システム設定' },
    ],
  },
];

/**
 * 子のメニューの画面の見出しを返します。
 *
 * @param slug - 画面のパス（先頭の / を除いたもの）
 * @returns 画面の見出し（メニューに無ければ null）
 * @author satoshi.nagashiba@gmail.com
 */
export function findPage(slug: string): MenuPage | null {
  for (const group of MENU_GROUPS) {
    const leaf = group.children.find((child) => child.slug === slug);
    if (leaf) return { title: leaf.label, group: group.label };
  }
  return null;
}

/**
 * パスの画面を持つ、親のメニューの ID を返します。
 *
 * @param pathname - 画面のパス
 * @returns 親のメニューの ID（子のメニューの画面でなければ null）
 * @author satoshi.nagashiba@gmail.com
 */
export function groupIdForPath(pathname: string): string | null {
  const slug = pathname.replace(/^\/+|\/+$/g, '');
  return MENU_GROUPS.find((group) => group.children.some((child) => child.slug === slug))?.id ?? null;
}
