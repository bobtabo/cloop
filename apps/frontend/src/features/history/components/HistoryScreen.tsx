/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { describeApiError } from '@cloop/api';
import Link from 'next/link';
import { useState } from 'react';

import { Button, EmptyState, ErrorState, Icon, IconButton, PageTitle, Spinner } from '@/shared/components';

import { useWearRecords } from '../hooks/useWearRecords';
import { isWearFiltered, NO_WEAR_FILTER } from '../types';
import { WearCalendar } from './WearCalendar';
import { WearFilterDialog } from './WearFilterDialog';
import { WearRecordCard } from './WearRecordCard';

const registerLinkClass =
  'flex min-h-[44px] items-center gap-1 rounded-full border border-primary-gradient-end bg-linear-to-b from-primary-gradient-start to-primary-gradient-end px-3.5 text-md font-extrabold text-text-on-primary shadow-card';

/**
 * 着用履歴の画面のコンポーネントです。
 * 一覧（絞り込み・未評価の印・続きの読み込み）とカレンダーを、アイコンで切り替えます（#41）。
 *
 * @returns 描画する要素
 */
export function HistoryScreen() {
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [filtering, setFiltering] = useState(false);
  const records = useWearRecords();
  const filtered = isWearFiltered(records.filter);
  const { state } = records;

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <PageTitle>着用履歴</PageTitle>
        <div className="flex items-center gap-1">
          {view === 'list' && (
            <IconButton
              icon="filter"
              label={filtered ? '絞り込み（条件あり）' : '絞り込み'}
              onClick={() => setFiltering(true)}
            />
          )}
          <IconButton
            icon={view === 'list' ? 'calendar' : 'history'}
            label={view === 'list' ? 'カレンダーで見る' : '一覧で見る'}
            onClick={() => setView(view === 'list' ? 'calendar' : 'list')}
          />
          <Link href="/history/new" className={registerLinkClass}>
            <Icon name="plus" size={18} />
            記録
          </Link>
        </div>
      </div>
      {view === 'calendar' ? (
        <WearCalendar />
      ) : (
        <div className="flex flex-col gap-3">
          {filtered && (
            <p className="flex items-center justify-between rounded-md bg-primary-soft px-3 py-1.5 text-sm">
              条件で絞り込んでいます。
              <button
                type="button"
                className="min-h-[44px] px-2 font-bold text-primary"
                onClick={() => records.setFilter(NO_WEAR_FILTER)}
              >
                条件をクリア
              </button>
            </p>
          )}
          {state.type === 'loading' && <Spinner label="着用履歴を読み込み中" />}
          {state.type === 'error' && (
            <ErrorState message={describeApiError(state.error).message} onRetry={records.reload} />
          )}
          {state.type === 'loaded' &&
            state.records.length === 0 &&
            (filtered ? (
              <EmptyState
                icon="search"
                title="条件に合う着用履歴はありません"
                description="条件を変えて、もう一度お試しください。"
              />
            ) : (
              <EmptyState
                icon="history"
                title="着用した服を記録しましょう"
                description="コーディネート提案の結果からも、着用した服装を登録できます。"
                action={
                  <Link href="/history/new" className={registerLinkClass}>
                    <Icon name="plus" size={18} />
                    着用履歴を登録する
                  </Link>
                }
              />
            ))}
          {state.type === 'loaded' && state.records.length > 0 && (
            <ul aria-label="着用履歴" className="flex flex-col gap-2">
              {state.records.map((record) => (
                <li key={record.id}>
                  <WearRecordCard record={record} />
                </li>
              ))}
            </ul>
          )}
          {records.moreError && (
            <p role="alert" className="text-sm font-bold text-danger">
              続きを読み込めませんでした。もう一度お試しください。
            </p>
          )}
          {state.type === 'loaded' && state.nextCursor && (
            <Button label="さらに読み込む" busy={records.loadingMore} onClick={records.loadMore} />
          )}
        </div>
      )}
      <WearFilterDialog
        open={filtering}
        filter={records.filter}
        onApply={records.setFilter}
        onClose={() => setFiltering(false)}
      />
    </>
  );
}
