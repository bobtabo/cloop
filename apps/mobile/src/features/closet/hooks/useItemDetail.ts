/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApiError, ErrorDescription } from '@cloop/api';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking } from 'react-native';

import type { ItemDetail } from '../types';
import { useItemAction } from './useItemAction';
import { useItemLoader } from './useItemLoader';
import { useItemOperations } from './useItemOperations';

/** 詳細の読み込みの状態。 */
export type ItemDetailState =
  { type: 'loading' } | { type: 'error'; error: ApiError } | { type: 'loaded'; item: ItemDetail };

/** 処理中の操作（画面に重ねる読み込みの表示・ボタンを押せなくするのに使う）。 */
export type ItemBusy = 'favorite' | 'save' | 'remove' | 'product' | 'unlink' | null;

/** 開いているダイアログ。 */
export type ItemDialog = 'none' | 'menu' | 'edit' | 'confirmRemove' | 'confirmProduct' | 'confirmUnlink';

/** 操作の結果。 */
export type ActionResult = { ok: true } | { ok: false; error: ErrorDescription };

/**
 * 外部から受け取った商品ページの URL を、http・https のときだけ返します。
 *
 * @param url - 商品ページの URL
 * @returns 開いてよい URL（開けなければ null）
 * @author satoshi.nagashiba@gmail.com
 */
export const safeProductUrl = (url: string): string | null => (/^https?:\/\//i.test(url) ? url : null);

/**
 * 商品ページを、OS のブラウザーで開きます（http・https のときだけ）。
 *
 * @param url - 商品ページの URL
 */
const openProductPage = (url: string) => {
  const safe = safeProductUrl(url);
  if (safe) void Linking.openURL(safe);
};

/**
 * アイテム詳細の画面のロジックです。
 * お気に入り・編集・削除・商品情報の取得と解除を行います（#41）。
 * 編集・削除・商品情報の操作は、楽観排他ロックのバージョンを付けて送ります。
 * お気に入りはバージョンを使いません。
 *
 * @param id - アイテム ID
 * @returns 状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useItemDetail(id: number) {
  const { state, setState, refresh, discardLoading } = useItemLoader(id);
  const { busy, run: send } = useItemAction();
  const [error, setError] = useState<ErrorDescription | null>(null);
  const [dialog, setDialog] = useState<ItemDialog>('none');
  const [photoIndex, setPhotoIndex] = useState(0);

  // 読み込み直したら、前の操作のエラー（競合など）は消す
  /** 前の操作のエラーを消し、アイテムを読み込み直します。 */
  const reload = useCallback(async () => {
    setError(null);
    await refresh();
  }, [refresh]);

  const item = state.type === 'loaded' ? state.item : null;
  // 画像が減ったら（編集・読み込み直し）、ある画像を出す
  const photos = item?.images ?? [];
  const shownIndex = photoIndex < photos.length ? photoIndex : 0;

  const operations = useItemOperations(id, item, {
    run: send,
    setState,
    discardLoading,
    setError,
    /** 開いているダイアログを閉じます。 */
    closeDialog: () => setDialog('none'),
    reload,
  });

  return {
    state,
    busy,
    error,
    reload: () => void reload(),
    photoIndex: shownIndex,
    setPhotoIndex,
    dialog,
    /** アイテムのメニューを開きます。 */
    openMenu: () => setDialog('menu'),
    /** アイテムの編集を開きます。 */
    openEdit: () => setDialog('edit'),
    /** 削除の確認を開きます。 */
    confirmRemove: () => setDialog('confirmRemove'),
    /** 商品情報の取得の確認を開きます。 */
    confirmProduct: () => setDialog('confirmProduct'),
    /** 商品情報の連携の解除の確認を開きます。 */
    confirmUnlink: () => setDialog('confirmUnlink'),
    /** 開いているダイアログを閉じます（処理中は閉じません）。 */
    closeDialog: () => {
      if (!busy) setDialog('none');
    },
    /** お気に入りを切り替えます（処理中は何もしません）。 */
    toggleFavorite: () => {
      if (!busy) operations.toggleFavorite();
    },
    save: operations.save,
    remove: () => void operations.remove(),
    fetchProduct: () => void operations.fetchProduct(),
    unlinkProduct: () => void operations.unlinkProduct(),
    /** 商品ページを、OS のブラウザーで開く（http・https のときだけ） */
    openProductPage,
    /** 前の画面に戻ります。 */
    back: () => router.back(),
  };
}

/** アイテム詳細の画面のロジックの戻り値。 */
export type ItemDetailModel = ReturnType<typeof useItemDetail>;
