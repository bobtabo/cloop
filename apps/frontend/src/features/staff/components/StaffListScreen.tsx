/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { StaffStatus } from '@cloop/shared';

import { type FilterOption, FilterTabs, PageHeader } from '@/shared/components';
import { TABLE, TABLE_HEAD, TH } from '@/shared/lib/ui-styles';

import { useStaffList } from '../hooks/useStaffList';
import { STAFF_STATUS_TONE } from '../lib/staff-status';
import type { StaffFilter } from '../types/staff-row';
import { StaffTableRow } from './StaffTableRow';

/** 表の見出し。 */
const COLUMNS = ['名前', '権限', '利用状態', '最終ログイン'];

/**
 * 管理サイトのアカウントの一覧の画面のコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function StaffListScreen() {
  const state = useStaffList();
  const options: FilterOption<StaffFilter>[] = [
    { value: 'all', label: 'すべて' },
    ...StaffStatus.items.map((item) => ({ value: item.code, label: item.label, tone: STAFF_STATUS_TONE[item.code] })),
  ];
  return (
    <>
      <PageHeader
        group="アカウント管理"
        title="アカウント一覧"
        description="管理サイトのアカウントの権限を変え、退職したメンバーなどのアカウントを削除します。自分自身と、最後の管理者は変えられません。"
      />
      {state.notice && (
        <p role="status" className="mt-6 text-base">
          {state.notice}
        </p>
      )}
      <div className="mt-8">
        <FilterTabs label="利用状態" options={options} value={state.filter} onChange={state.setFilter} />
      </div>
      <table className={`${TABLE} mt-6`}>
        <thead className={TABLE_HEAD}>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} className={TH}>
                {column}
              </th>
            ))}
            <th className={TH}>
              <span className="sr-only">操作</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {state.staffs.map((staff) => (
            <StaffTableRow
              key={staff.id}
              staff={staff}
              lockReason={state.lockReason(staff)}
              onChangeRole={(role) => state.changeRole(staff, role)}
              onChangeStatus={(status, message) => state.changeStatus(staff, status, message)}
              onDelete={() => state.remove(staff)}
            />
          ))}
        </tbody>
      </table>
    </>
  );
}
