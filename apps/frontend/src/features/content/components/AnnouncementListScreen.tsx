/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Plus } from 'lucide-react';

import { type FilterOption, FilterTabs, MockNotice, PageHeader } from '@/shared/components';
import { BUTTON_PRIMARY, TABLE, TABLE_HEAD, TH } from '@/shared/lib/ui-styles';

import { useAnnouncements } from '../hooks/useAnnouncements';
import { ANNOUNCEMENT_STATUS } from '../lib/content-status';
import type { AnnouncementFilter } from '../types/content';
import { AnnouncementEditor } from './AnnouncementEditor';
import { AnnouncementTableRow } from './AnnouncementTableRow';

/** 表の見出し。 */
const COLUMNS = ['状態', 'タイトル', '公開の期間', '版', '更新'];

/**
 * お知らせの一覧の画面のコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function AnnouncementListScreen() {
  const state = useAnnouncements();
  if (state.editing) {
    return <AnnouncementEditor target={state.editing} onBack={state.close} onSave={state.save} />;
  }
  const statuses = ['draft', 'scheduled', 'published', 'ended'] as const;
  const options: FilterOption<AnnouncementFilter>[] = [
    { value: 'all', label: 'すべて', count: state.counts.all },
    ...statuses.map((s) => ({
      value: s,
      label: ANNOUNCEMENT_STATUS[s].label,
      count: state.counts[s],
      tone: ANNOUNCEMENT_STATUS[s].tone,
    })),
  ];
  return (
    <>
      <PageHeader
        group="コンテンツ管理"
        title="お知らせ"
        description="スマホアプリのお知らせを作って、公開の期間を決めます。"
        actions={
          <button type="button" onClick={() => state.edit('new')} className={BUTTON_PRIMARY}>
            <Plus className="size-5" aria-hidden />
            お知らせを作る
          </button>
        }
      />
      <MockNotice />
      {state.notice && (
        <p role="status" className="mt-6 text-base">
          {state.notice}
        </p>
      )}
      <div className="mt-8">
        <FilterTabs label="公開の状態" options={options} value={state.filter} onChange={state.setFilter} />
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
          {state.announcements.map((row) => (
            <AnnouncementTableRow key={row.id} announcement={row} onEdit={() => state.edit(row)} />
          ))}
        </tbody>
      </table>
    </>
  );
}
