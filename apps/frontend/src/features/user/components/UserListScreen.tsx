/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type FilterOption, FilterTabs, MockNotice, PageHeader, SearchField } from '@/shared/components';
import { TABLE, TABLE_HEAD, TH } from '@/shared/lib/ui-styles';

import { useUserList } from '../hooks/useUserList';
import type { UserFilter } from '../types/user-row';
import { UserDetailPanel } from './UserDetailPanel';
import { UserTableRow } from './UserTableRow';

/** 表の見出し。 */
const COLUMNS = ['ID', 'ニックネーム', 'ログイン', '地域', '登録日時', '最後に使った日時', '利用状態'];

/**
 * ユーザー管理の画面のコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function UserListScreen() {
  const list = useUserList();
  const options: FilterOption<UserFilter>[] = [
    { value: 'all', label: 'すべて', count: list.counts.all },
    { value: 'active', label: '利用中', count: list.counts.active, tone: 'green' },
    { value: 'suspended', label: '利用停止', count: list.counts.suspended, tone: 'red' },
  ];
  return (
    <>
      <PageHeader title="ユーザー管理" description="スマホアプリの利用者を探して、利用の停止・解除をします。" />
      <MockNotice />
      <div className="mt-8 flex items-center justify-between gap-6">
        <SearchField
          label="利用者を探す"
          placeholder="ニックネーム・利用者 ID"
          value={list.keyword}
          onChange={list.setKeyword}
        />
        <FilterTabs label="利用状態" options={options} value={list.filter} onChange={list.setFilter} />
      </div>
      {list.users.length === 0 ? (
        <p className="mt-8 text-base text-text-muted">条件に合う利用者はいません。</p>
      ) : (
        <table className={`${TABLE} mt-6`}>
          <thead className={TABLE_HEAD}>
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} className={TH}>
                  {column}
                </th>
              ))}
              <th className={TH}>
                <span className="sr-only">詳細</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.users.map((user) => (
              <UserTableRow key={user.id} user={user} onOpen={() => list.select(user.id)} />
            ))}
          </tbody>
        </table>
      )}
      {list.selected && (
        <UserDetailPanel
          user={list.selected}
          notice={list.notice}
          onClose={() => list.select(null)}
          onSuspend={list.suspend}
          onResume={list.resume}
        />
      )}
    </>
  );
}
