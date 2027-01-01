/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalHistoryRow } from '../types/approval-history-row';

/** 一覧に出す、仮の承認履歴。 */
export const MOCK_APPROVAL_HISTORY: readonly ApprovalHistoryRow[] = [
  {
    id: 6,
    staffName: '運用 花子',
    staffEmail: 'hanako@example.com',
    result: 'approved',
    approverName: '管理 太郎',
    channel: 'slack',
    decidedAt: '2026/12/31 18:12',
  },
  {
    id: 5,
    staffName: '外部 三郎',
    staffEmail: 'saburo@example.net',
    result: 'rejected',
    approverName: '管理 太郎',
    channel: 'admin_site',
    decidedAt: '2026/12/18 14:03',
  },
  {
    id: 4,
    staffName: '保守 次郎',
    staffEmail: 'jiro@example.com',
    result: 'approved',
    approverName: '管理 太郎',
    channel: 'admin_site',
    decidedAt: '2026/11/02 09:40',
  },
  {
    id: 1,
    staffName: '管理 太郎',
    staffEmail: 'taro@example.com',
    result: 'approved',
    approverName: null,
    channel: 'bootstrap',
    decidedAt: '2026/10/01 10:00',
  },
];
