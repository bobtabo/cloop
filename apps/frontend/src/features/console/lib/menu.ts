/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { StaffRole } from '@cloop/shared';
import { Bug, FileText, Home, ShieldCheck, Users, Wrench } from 'lucide-react';

import type { MenuGroup } from '../types/menu';
import { hasRole } from './role';

/** ホームのパス。 */
export const HOME_PATH = '/home';

/** サイドバーのホームの項目。 */
export const HOME_ITEM = { label: 'ホーム', icon: Home } as const;

/** デバッグのメニュー（デバッグが増えていくため、子が 1 つでも開いて出す）。 */
const DEBUG_GROUP: MenuGroup = {
  id: 'debug',
  label: 'デバッグ',
  icon: Bug,
  role: 'administrator',
  children: [{ slug: 'debug-slack', label: 'Slack 通知' }],
  submenu: true,
};

/**
 * サイドバーの親のメニューと、その子のメニュー（メニュー・画面のパスのもとにする）。
 * 子が 1 つのメニューは、親を開かずに、その画面へ直接移ります（`submenu` のメニューを除く）。
 */
export const MENU_GROUPS: readonly MenuGroup[] = [
  {
    id: 'users',
    label: 'ユーザー管理',
    icon: Users,
    role: 'operator',
    children: [{ slug: 'users', label: 'ユーザー管理' }],
  },
  {
    id: 'contents',
    label: 'コンテンツ管理',
    icon: FileText,
    role: 'operator',
    children: [
      { slug: 'announcements', label: 'お知らせ' },
      { slug: 'policy-terms', label: '利用規約' },
      { slug: 'policy-privacy', label: 'プライバシーポリシー' },
    ],
  },
  {
    id: 'accounts',
    label: 'アカウント管理',
    icon: ShieldCheck,
    role: 'administrator',
    children: [
      { slug: 'staffs', label: 'アカウント一覧' },
      { slug: 'approvals', label: '利用申請' },
      { slug: 'approval-history', label: '承認履歴' },
    ],
  },
  {
    id: 'maintenance',
    label: 'メンテナンス管理',
    icon: Wrench,
    role: 'administrator',
    children: [{ slug: 'maintenance', label: 'メンテナンス管理' }],
  },
  // デバッグのメニューは、ローカルで設定したときだけ出す（API もバックエンドの設定で有効にしたときだけ受け付ける）
  ...(process.env.NEXT_PUBLIC_ADMIN_DEBUG === 'true' ? [DEBUG_GROUP] : []),
];

/**
 * アカウントの権限で使える親のメニューを返します。
 * Guest には業務のメニューを出しません。
 *
 * @param account - ログイン中のアカウント
 * @returns 使える親のメニュー
 * @author satoshi.nagashiba@gmail.com
 */
export function menuGroupsFor(account: components['schemas']['StaffMe']): MenuGroup[] {
  return MENU_GROUPS.filter((group) => hasRole(account, group.role));
}

/**
 * パスの画面に要る権限を返します。
 *
 * @param pathname - 画面のパス
 * @returns 要る権限（ホームなど、すべての権限で使える画面は guest）
 * @author satoshi.nagashiba@gmail.com
 */
export function requiredRoleForPath(pathname: string): StaffRole {
  // デバッグの画面は、メニューに出さないときも Administrator だけにする
  const groupId = groupIdForPath(pathname);
  return [...MENU_GROUPS, DEBUG_GROUP].find((group) => group.id === groupId)?.role ?? 'guest';
}

/**
 * 子が 1 つのメニューの、移る先のパスを返します。
 *
 * @param group - 親のメニュー
 * @returns 移る先のパス（子が 2 つ以上・サブメニューなら null）
 * @author satoshi.nagashiba@gmail.com
 */
export function directPathOf(group: MenuGroup): string | null {
  const [only, ...rest] = group.children;
  return only && rest.length === 0 && group.submenu !== true ? `/${only.slug}` : null;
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
  return [...MENU_GROUPS, DEBUG_GROUP].find((group) => group.children.some((child) => child.slug === slug))?.id ?? null;
}
