/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { describeApiError, errorMessages } from '@cloop/api';
import { ExternalService } from '@cloop/shared';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { Button, ErrorState, Icon, IconButton, LoadingOverlay, Spinner } from '@/shared/components';

import { useItemDetail } from '../hooks/useItemDetail';
import type { Item } from '../types';
import { type ItemDetailDialog, ItemConfirmDialogs } from './ItemConfirmDialogs';
import { ItemEditDialog } from './ItemEditDialog';
import { ItemInfoPanel } from './ItemInfoPanel';
import { ProductPanel } from './ProductPanel';

/** 商品情報を探すサービス（読み込みの表示に出す）。 */
const PRODUCT_SERVICES = ExternalService.items.map((service) => service.label).join('・');

/**
 * アイテム詳細の画面のコンポーネントです。
 * URL の `?id=` のアイテムを出します（静的エクスポートのため、パスではなくクエリで受け取ります）。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ItemDetailScreen() {
  const id = Number(useSearchParams().get('id'));
  if (!Number.isSafeInteger(id) || id <= 0) return <ErrorState message={errorMessages.not_found} />;
  return <ItemDetailContent key={id} id={id} />;
}

/**
 * アイテム詳細の中身のコンポーネントです（#41）。
 * 画像・お気に入り・属性・着用の集計・商品情報と、編集・削除の操作を出します。
 *
 * @param props - アイテム ID
 * @returns 描画する要素
 */
function ItemDetailContent({ id }: { id: number }) {
  const detail = useItemDetail(id);
  const [dialog, setDialog] = useState<ItemDetailDialog>('none');
  const [reloading, setReloading] = useState(false);
  const { state } = detail;
  /** 開いているダイアログを閉じます。 */
  const close = () => setDialog('none');

  if (state.type === 'loading') {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="読み込み中" />
      </div>
    );
  }
  if (state.type === 'error') {
    const description = describeApiError(state.error);
    return (
      <>
        <ErrorState
          message={description.message}
          retrying={reloading}
          onRetry={
            description.action === 'back'
              ? undefined
              : () => {
                  setReloading(true);
                  void detail.reload().finally(() => setReloading(false));
                }
          }
        />
        <BackLink />
      </>
    );
  }

  const { item } = state;
  // 操作は 1 つずつ行う（お気に入りの送信中に編集を保存して、表示が食い違わないように）
  const busy = detail.busy !== null;
  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        <BackLink />
        <h1 className="flex-1 text-title font-extrabold">{item.name}</h1>
        <IconButton
          icon="heart"
          label={item.is_favorite ? 'お気に入りを解除' : 'お気に入りに登録'}
          aria-pressed={item.is_favorite}
          className={item.is_favorite ? 'text-favorite' : undefined}
          onClick={detail.toggleFavorite}
        />
      </div>
      <ItemImages item={item} />
      {detail.error && (
        <div role="alert" className="mb-2.5 flex flex-col gap-2 text-sm font-bold text-danger">
          <p>{detail.error.message}</p>
          {detail.error.action === 'reload' && (
            <Button label="最新の内容を読み込む" icon="refresh" onClick={() => void detail.reload()} />
          )}
        </div>
      )}
      <ItemInfoPanel item={item} />
      {item.product ? (
        <ProductPanel product={item.product} disabled={busy} onUnlink={() => setDialog('unlink')} />
      ) : null}
      <div className="flex flex-col gap-2.5">
        <Button label="商品情報を取得" icon="search" submit disabled={busy} onClick={() => setDialog('product')} />
        <p className="text-center text-sm text-text-muted">
          {PRODUCT_SERVICES}で商品を検索し、アイテム情報を商品情報で上書きします。
        </p>
        <Button label="編集" icon="edit" variant="primary" disabled={busy} onClick={() => setDialog('edit')} />
        <Button
          label="アイテムを削除"
          icon="trash"
          variant="danger"
          disabled={busy}
          onClick={() => setDialog('remove')}
        />
      </div>

      {dialog === 'edit' && (
        <ItemEditDialog
          key={item.version}
          open
          item={item}
          busy={detail.busy === 'save'}
          onSave={detail.save}
          onReload={detail.reload}
          onClose={close}
        />
      )}
      <ItemConfirmDialogs dialog={dialog} detail={detail} onClose={close} />
      <LoadingOverlay open={detail.busy === 'product'} message="商品情報を検索中…" description={PRODUCT_SERVICES} />
    </>
  );
}

/**
 * クローゼットへ戻るリンクです。
 *
 * @returns 描画する要素
 */
function BackLink() {
  return (
    <Link
      href="/closet"
      aria-label="クローゼットへ戻る"
      className="flex size-11 items-center justify-center rounded-full"
    >
      <Icon name="back" />
    </Link>
  );
}

/**
 * アイテムの画像を横に並べて出します（先頭が代表画像）。
 *
 * @param props - アイテム
 * @returns 描画する要素
 */
function ItemImages({ item }: { item: Item }) {
  if (item.images.length === 0) return null;
  return (
    <ul aria-label="アイテム画像" className="mb-2.5 flex snap-x gap-2 overflow-x-auto">
      {item.images.map((image, index) => (
        <li key={image.id} className="w-4/5 shrink-0 snap-start">
          <img
            src={image.url}
            alt={`${item.name}（${index + 1} 枚目）`}
            className="aspect-square w-full rounded-lg bg-photo-background object-cover"
          />
        </li>
      ))}
    </ul>
  );
}
