/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError, type ErrorDescription, networkError } from '@cloop/api';
import { router } from 'expo-router';

import { useApi } from '@/features/auth';
import { useToast } from '@/shared/components';

import type { ItemAttributes, ItemDetail } from '../types';
import type { useItemAction } from './useItemAction';
import type { ActionResult, ItemDetailState } from './useItemDetail';

/** 操作が使う、アイテム詳細の状態と操作 */
type OperationContext = {
  /** 操作を送る処理 */
  run: ReturnType<typeof useItemAction>['run'];
  setState: (state: ItemDetailState | ((previous: ItemDetailState) => ItemDetailState)) => void;
  /** 始まっている読み込みの結果を使わないようにする */
  discardLoading: () => void;
  setError: (error: ErrorDescription | null) => void;
  closeDialog: () => void;
  reload: () => Promise<void>;
};

/**
 * 読み込んだアイテムのお気に入りを変えた状態を作る関数を返します。
 *
 * @param isFavorite - お気に入りか
 * @returns 前の状態から次の状態を作る関数（読み込んでいなければ変えない）
 */
const withFavorite =
  (isFavorite: boolean) =>
  (previous: ItemDetailState): ItemDetailState =>
    previous.type === 'loaded' ? { type: 'loaded', item: { ...previous.item, is_favorite: isFavorite } } : previous;

/**
 * アイテムへの操作（お気に入り・編集・削除・商品情報の取得と解除）を作ります。
 * 編集・削除・商品情報の操作は、楽観排他ロックのバージョンを付けて送ります。
 * お気に入りはバージョンを使いません。
 *
 * @param id - アイテム ID
 * @param item - 読み込んだアイテム（読み込んでいなければ null）
 * @param context - アイテム詳細の状態と操作
 * @returns 操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useItemOperations(
  id: number,
  item: ItemDetail | null,
  { run: send, setState, discardLoading, setError, closeDialog, reload }: OperationContext,
) {
  const api = useApi();
  const { showToast } = useToast();
  const path = { params: { path: { id } } };

  /**
   * 操作を送ります（前の操作のエラーは消します）。
   *
   * @param args - 操作の種類・送る処理・送れたときの続きの処理
   * @returns 操作の結果
   */
  const run: typeof send = (...args) => {
    setError(null);
    return send(...args);
  };

  /**
   * お気に入りを切り替えます。
   * 先に表示を変え、失敗したら戻します。
   */
  const toggleFavorite = () => {
    if (!item) return;
    const next = !item.is_favorite;
    // 先に表示を変え、失敗したら戻す
    setState({ type: 'loaded', item: { ...item, is_favorite: next } });
    void run('favorite', () => api.PATCH('/items/{id}/favorite', { ...path, body: { is_favorite: next } })).then(
      (result) => {
        if (result.ok) {
          // 送っているあいだに始まった読み込みの結果は使わず（古い値で上書きしないように）、送った値を出す
          discardLoading();
          setState(withFavorite(next));
          return;
        }
        setState(withFavorite(!next));
        setError(result.error);
      },
    );
  };

  /**
   * アイテムの情報を保存し、読み込み直します。
   *
   * @param attributes - アイテムの情報
   * @returns 操作の結果
   */
  const save = async (attributes: ItemAttributes): Promise<ActionResult> => {
    if (!item) return { ok: false, error: describeApiError(networkError()) };
    const result = await run(
      'save',
      () =>
        api.PUT('/items/{id}/update', {
          ...path,
          // 画像はいまの並び順のまま送る（画像の差し替えはアイテム登録の画面で扱う）
          body: { ...attributes, images: item.images.map((image) => ({ image_id: image.id })), version: item.version },
        }),
      async () => {
        closeDialog();
        showToast('アイテムを保存しました');
        await reload();
      },
    );
    // 競合したら、ダイアログを閉じたあとも最新の内容を読み込めるようにする
    if (!result.ok && result.error.action === 'reload') setError(result.error);
    return result;
  };

  /**
   * アイテムを削除し、クローゼットへ戻ります。
   */
  const remove = async () => {
    if (!item) return;
    const result = await run('remove', () =>
      api.DELETE('/items/{id}/delete', { ...path, body: { version: item.version } }),
    );
    closeDialog();
    if (!result.ok) {
      setError(result.error);
      return;
    }
    showToast('アイテムを削除しました');
    router.navigate('/closet');
  };

  /**
   * 商品情報を取得し、アイテムの情報を上書きします。
   */
  const fetchProduct = async () => {
    if (!item) return;
    closeDialog();
    const result = await run(
      'product',
      () => api.POST('/items/{id}/product/store', { ...path, body: { version: item.version } }),
      (data) => {
        // 送っているあいだに始まった読み込みの結果は使わない
        discardLoading();
        setState({ type: 'loaded', item: data as ItemDetail });
        showToast('商品情報を取得しました');
      },
    );
    if (!result.ok) setError(result.error);
  };

  /**
   * 商品情報の連携を解除し、読み込み直します。
   */
  const unlinkProduct = async () => {
    if (!item) return;
    closeDialog();
    const result = await run(
      'unlink',
      () => api.DELETE('/items/{id}/product/delete', { ...path, body: { version: item.version } }),
      async () => {
        showToast('商品情報の連携を解除しました');
        await reload();
      },
    );
    if (!result.ok) setError(result.error);
  };

  return { toggleFavorite, save, remove, fetchProduct, unlinkProduct };
}
