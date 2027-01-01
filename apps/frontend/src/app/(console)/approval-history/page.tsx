/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { ApprovalHistoryScreen } from '@/features/approval';

export const metadata: Metadata = {
  title: '承認履歴 | cloop Admin Console',
  description: 'cloop の管理サイトの承認履歴の画面です。',
};

/**
 * 承認履歴の画面です。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function ApprovalHistoryPage() {
  return <ApprovalHistoryScreen />;
}
