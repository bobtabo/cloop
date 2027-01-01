/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { ApprovalChannel, ApprovalResult } from '@cloop/shared';

import { type FilterOption, FilterTabs, MockNotice, PageHeader, StatusBadge } from '@/shared/components';
import { TABLE, TABLE_HEAD, TD, TH, TR } from '@/shared/lib/ui-styles';

import { useApprovalHistory } from '../hooks/useApprovalHistory';
import type { ApprovalHistoryFilter } from '../types/approval-history-row';

/** 表の見出し。 */
const COLUMNS = ['承認日時', 'アカウント', '結果', '承認者', '操作した場所'];

/**
 * 承認履歴の画面のコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ApprovalHistoryScreen() {
  const state = useApprovalHistory();
  const options: FilterOption<ApprovalHistoryFilter>[] = [
    { value: 'all', label: 'すべて' },
    ...ApprovalResult.items.map((item) => ({
      value: item.code,
      label: item.label,
      tone: item.code === 'approved' ? ('green' as const) : ('gray' as const),
    })),
  ];
  return (
    <>
      <PageHeader
        group="アカウント管理"
        title="承認履歴"
        description="利用申請を、だれが・いつ・どこで承認・拒否したかを確かめます。"
      />
      <MockNotice />
      <div className="mt-8">
        <FilterTabs label="結果" options={options} value={state.filter} onChange={state.setFilter} />
      </div>
      <table className={`${TABLE} mt-6`}>
        <thead className={TABLE_HEAD}>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} className={TH}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {state.rows.map((row) => (
            <tr key={row.id} className={TR}>
              <td className={`${TD} text-sm`}>{row.decidedAt}</td>
              <td className={TD}>
                <p className="font-bold">{row.staffName}</p>
                <p className="text-sm text-text-muted">{row.staffEmail}</p>
              </td>
              <td className={TD}>
                <StatusBadge tone={row.result === 'approved' ? 'green' : 'gray'}>
                  {ApprovalResult.label(row.result)}
                </StatusBadge>
              </td>
              <td className={TD}>{row.approverName ?? '—'}</td>
              <td className={TD}>{ApprovalChannel.label(row.channel)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
