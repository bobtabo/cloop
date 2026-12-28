/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { describeApiError, errorMessages } from '@cloop/api';
import { Category, Color, ExternalService, Thickness } from '@cloop/shared';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import {
  Button,
  ConfirmDialog,
  ErrorState,
  Icon,
  IconButton,
  LoadingOverlay,
  Panel,
  Spinner,
} from '@/shared/components';

import { type ItemDetail, useItemDetail } from '../hooks/useItemDetail';
import type { Item } from '../types';
import { ItemEditDialog } from './ItemEditDialog';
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

type Dialog = 'none' | 'edit' | 'remove' | 'product' | 'unlink';

/**
 * アイテム詳細の中身のコンポーネントです（#41）。
 * 画像・お気に入り・属性・着用の集計・商品情報と、編集・削除の操作を出します。
 *
 * @param props - アイテム ID
 * @returns 描画する要素
 */
function ItemDetailContent({ id }: { id: number }) {
  const detail = useItemDetail(id);
  const [dialog, setDialog] = useState<Dialog>('none');
  const [reloading, setReloading] = useState(false);
  const { state } = detail;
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
 * アイテムの属性・着用の集計・メモのパネルのコンポーネントです。
 *
 * @param props - アイテム
 * @returns 描画する要素
 */
function ItemInfoPanel({ item }: { item: Item }) {
  return (
    <Panel title="アイテム情報" icon="shirt">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 pb-2 text-md">
        <Attribute label="カテゴリー" value={Category.label(item.category)} />
        <Attribute label="カラー" value={item.color ? Color.label(item.color) : null} />
        <Attribute label="ブランド" value={item.brand} />
        <Attribute
          label="購入価格"
          value={
            item.purchase_price === null || item.purchase_price === undefined
              ? null
              : `${item.purchase_price.toLocaleString('ja-JP')} 円`
          }
        />
        <Attribute label="購入日" value={item.purchase_date} />
        <Attribute label="柄" value={item.pattern} />
        <Attribute label="素材" value={item.material} />
        <Attribute label="生地の厚さ" value={item.thickness ? Thickness.label(item.thickness) : null} />
        <Attribute label="サイズ" value={item.size} />
        <Attribute label="購入ショップ" value={item.purchase_shop} />
        <Attribute label="着用回数" value={`${item.wear_count} 回`} />
        <Attribute label="最終着用日" value={item.last_worn_on} />
      </dl>
      {item.memo && <p className="pb-2 text-md whitespace-pre-wrap">{item.memo}</p>}
    </Panel>
  );
}

type ItemConfirmDialogsProps = {
  /** 開いているダイアログ */
  dialog: Dialog;
  detail: ItemDetail;
  onClose: () => void;
};

/**
 * 商品情報の取得・連携の解除・アイテムの削除の確認のコンポーネントです。
 *
 * @param props - 開いているダイアログ・アイテム詳細の状態と操作・閉じる処理
 * @returns 描画する要素
 */
function ItemConfirmDialogs({ dialog, detail, onClose }: ItemConfirmDialogsProps) {
  return (
    <>
      <ConfirmDialog
        open={dialog === 'product'}
        title="商品情報を取得"
        message="見つかった商品の情報で、アイテム名・カテゴリー・カラー・ブランドなどを上書きします。画像・購入価格・購入日は変わりません。"
        confirmLabel="取得して上書きする"
        variant="primary"
        onConfirm={() => {
          onClose();
          void detail.fetchProduct();
        }}
        onClose={onClose}
      />
      <ConfirmDialog
        open={dialog === 'unlink'}
        title="商品情報の連携の解除"
        message="商品情報の連携を解除します。上書きしたアイテム情報は元に戻りません。"
        confirmLabel="解除する"
        busy={detail.busy === 'unlink'}
        onConfirm={() => void detail.unlinkProduct().then(onClose)}
        onClose={detail.busy === 'unlink' ? () => undefined : onClose}
      />
      <ConfirmDialog
        open={dialog === 'remove'}
        title="アイテムを削除"
        message="このアイテムを削除します。着用履歴からは、削除後も参照できます。"
        confirmLabel="削除する"
        busy={detail.busy === 'remove'}
        onConfirm={() => void detail.remove().then(onClose)}
        onClose={detail.busy === 'remove' ? () => undefined : onClose}
      />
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

/**
 * 属性の 1 行です。
 * 未設定なら「未設定」と出します。
 *
 * @param props - 見出し・値
 * @returns 描画する要素
 */
function Attribute({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <>
      <dt className="text-text-muted">{label}</dt>
      <dd className={value ? undefined : 'text-text-muted'}>{value || '未設定'}</dd>
    </>
  );
}
