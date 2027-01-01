/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { StaffListScreen } from '@/features/staff';

export const metadata: Metadata = {
  title: 'アカウント一覧 | cloop Admin Console',
  description: 'cloop の管理サイトのアカウント一覧（権限・利用状態の変更）の画面です。',
};

/**
 * アカウント一覧の画面です。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function StaffsPage() {
  return <StaffListScreen />;
}
