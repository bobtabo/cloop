/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { UserListScreen } from '@/features/user';

export const metadata: Metadata = {
  title: 'ユーザー管理 | cloop Admin Console',
  description: 'cloop の管理サイトのユーザー管理（利用者の検索・利用停止）の画面です。',
};

/**
 * ユーザー管理の画面です。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function UsersPage() {
  return <UserListScreen />;
}
