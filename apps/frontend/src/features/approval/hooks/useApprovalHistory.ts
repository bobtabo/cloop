/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useState } from 'react';

import { MOCK_APPROVAL_HISTORY } from '../lib/mock-approval-history';
import type { ApprovalHistoryFilter, ApprovalHistoryRow } from '../types/approval-history-row';

/** 承認履歴の状態と操作。 */
export type ApprovalHistoryState = {
  /** 絞り込んだ履歴（新しい順） */
  rows: ApprovalHistoryRow[];
  /** 結果の絞り込み */
  filter: ApprovalHistoryFilter;
  /** 結果の絞り込みを変えます。 */
  setFilter: (filter: ApprovalHistoryFilter) => void;
};

/**
 * 承認履歴を、仮のデータで絞り込みます（モック）。
 *
 * @returns 承認履歴の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useApprovalHistory(): ApprovalHistoryState {
  const [filter, setFilter] = useState<ApprovalHistoryFilter>('all');
  return {
    rows: MOCK_APPROVAL_HISTORY.filter((row) => filter === 'all' || row.result === filter),
    filter,
    setFilter,
  };
}
