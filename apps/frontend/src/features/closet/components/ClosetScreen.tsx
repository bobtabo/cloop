/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { describeApiError } from '@cloop/api';

import Link from 'next/link';

import { Button, EmptyState, ErrorState, Icon, PageTitle, Spinner } from '@/shared/components';

import { useCloset } from '../hooks/useCloset';
import { isFiltered } from '../types';
import { ClosetFilterBar } from './ClosetFilterBar';
import { ItemCard } from './ItemCard';

/**
 * クローゼットのコンポーネントです（#41）。
 * 絞り込み・アイテムの一覧・続きの読み込み・空の表示を出します。
 *
 * @returns 描画する要素
 */
export function ClosetScreen() {
  const closet = useCloset();
  const { state } = closet;

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <PageTitle>クローゼット</PageTitle>
        <Link
          href="/closet/new"
          className="flex min-h-[44px] items-center gap-1 rounded-full border border-primary-gradient-end bg-linear-to-b from-primary-gradient-start to-primary-gradient-end px-3.5 text-md font-extrabold text-text-on-primary shadow-card"
        >
          <Icon name="plus" size={18} />
          登録
        </Link>
      </div>
      <ClosetFilterBar filter={closet.filter} onChange={closet.setFilter} />
      {state.type === 'loading' && (
        <div className="flex justify-center py-16">
          <Spinner label="読み込み中" />
        </div>
      )}
      {state.type === 'error' && <ErrorState message={describeApiError(state.error).message} onRetry={closet.reload} />}
      {state.type === 'loaded' &&
        (state.items.length === 0 ? (
          isFiltered(closet.filter) ? (
            <EmptyState
              icon="search"
              title="条件に合うアイテムがありません"
              description="絞り込みを変えてお試しください。"
            />
          ) : (
            <EmptyState
              icon="closet"
              title="アイテムを登録しましょう"
              description="手持ちの服を登録すると、AI が服装を提案します。"
              action={
                <Link
                  href="/closet/new"
                  className="flex min-h-[46px] items-center justify-center rounded-full border border-border-control bg-surface-bright px-5 font-extrabold shadow-card"
                >
                  アイテムを登録する
                </Link>
              }
            />
          )
        ) : (
          <>
            <ul aria-label="アイテム" className="grid grid-cols-2 gap-2.5">
              {state.items.map((item) => (
                <li key={item.id}>
                  <ItemCard item={item} />
                </li>
              ))}
            </ul>
            {closet.moreError && (
              <p role="alert" className="mt-3 text-sm font-bold text-danger">
                {describeApiError(closet.moreError).message}
              </p>
            )}
            {state.nextCursor && (
              <div className="mt-3">
                <Button label="もっと見る" busy={closet.loadingMore} onClick={closet.loadMore} />
              </div>
            )}
          </>
        ))}
    </>
  );
}
