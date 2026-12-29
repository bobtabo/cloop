/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { ManagementRole } from '@cloop/shared';
import { Home, Layers, Settings, ShieldCheck, Users } from 'lucide-react';

import type { MenuGroup, MenuPage } from '../types/menu';
import { hasRole } from './role';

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
    role: 'operator',
    children: [
      { slug: 'users', label: 'ユーザー一覧' },
      { slug: 'admins', label: '管理者一覧' },
    ],
  },
  {
    id: 'masters',
    label: 'マスター管理',
    icon: Layers,
    role: 'operator',
    children: [
      { slug: 'categories', label: 'カテゴリ一覧' },
      { slug: 'brands', label: 'ブランド一覧' },
    ],
  },
  {
    id: 'system',
    label: 'システム管理',
    icon: Settings,
    role: 'operator',
    children: [
      { slug: 'announcements', label: 'お知らせ管理' },
      { slug: 'settings', label: 'システム設定' },
    ],
  },
];

/** 管理サイトのアカウントの管理（Administrator だけ、画面は準備中の画面と別に作る）。 */
export const ACCOUNT_GROUP: MenuGroup = {
  id: 'accounts',
  label: 'アカウント管理',
  icon: ShieldCheck,
  role: 'administrator',
  children: [{ slug: 'approvals', label: '利用申請' }],
};

/** すべての親のメニュー。 */
const ALL_GROUPS: readonly MenuGroup[] = [...MENU_GROUPS, ACCOUNT_GROUP];

/**
 * アカウントの権限で使える親のメニューを返します。
 * Guest には業務のメニューを出しません。
 *
 * @param account - ログイン中のアカウント
 * @returns 使える親のメニュー
 * @author satoshi.nagashiba@gmail.com
 */
export function menuGroupsFor(account: components['schemas']['ManagementAccountMe']): MenuGroup[] {
  return ALL_GROUPS.filter((group) => hasRole(account, group.role));
}

/**
 * パスの画面に要る権限を返します。
 *
 * @param pathname - 画面のパス
 * @returns 要る権限（ホームなど、すべての権限で使える画面は guest）
 * @author satoshi.nagashiba@gmail.com
 */
export function requiredRoleForPath(pathname: string): ManagementRole {
  const groupId = groupIdForPath(pathname);
  return ALL_GROUPS.find((group) => group.id === groupId)?.role ?? 'guest';
}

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
  return ALL_GROUPS.find((group) => group.children.some((child) => child.slug === slug))?.id ?? null;
}
