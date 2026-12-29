/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { ApprovalScreen } from '@/features/approval';

export const metadata: Metadata = {
  title: '利用申請 | cloop Admin Console',
  description: 'cloop の管理サイトの利用申請（アカウントの承認・拒否）の画面です。',
};

/**
 * 利用申請の画面です（Administrator だけ）。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function ApprovalsPage() {
  return <ApprovalScreen />;
}
