/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ApiError, apiErrorOf, describeApiError, type ErrorDescription, networkError } from '@cloop/api';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';

import { useApi } from '@/features/auth';
import { useToast } from '@/shared/components';

import type { Item, ItemAttributes } from '../types';
import { useItemLoader } from './useItemLoader';

/** 詳細の読み込みの状態。 */
export type ItemDetailState = { type: 'loading' } | { type: 'error'; error: ApiError } | { type: 'loaded'; item: Item };

/** 処理中の操作（画面に重ねる読み込みの表示に使う）。 */
export type ItemBusy = 'favorite' | 'save' | 'remove' | 'product' | 'unlink' | null;

/** 操作の結果。 */
export type ActionResult = { ok: true } | { ok: false; error: ErrorDescription };

/** アイテム詳細の状態と操作。 */
export type ItemDetail = {
  state: ItemDetailState;
  busy: ItemBusy;
  /** 直前の操作のエラー（編集のダイアログの外で出すもの）。 */
  error: ErrorDescription | null;
  reload: () => Promise<void>;
  toggleFavorite: () => void;
  save: (attributes: ItemAttributes) => Promise<ActionResult>;
  remove: () => Promise<void>;
  fetchProduct: () => Promise<void>;
  unlinkProduct: () => Promise<void>;
};

type Response = { data?: unknown; error?: unknown; response: globalThis.Response };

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
 * アイテムの詳細を読み込み、お気に入り・編集・削除・商品情報の取得と解除の操作を作ります（#41）。
 * 編集・削除・商品情報の操作は、楽観排他ロックのバージョンを付けて送ります。
 * お気に入りはバージョンを使いません。
 *
 * @param id - アイテム ID
 * @returns 状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useItemDetail(id: number): ItemDetail {
  const api = useApi();
  const router = useRouter();
  const { showToast } = useToast();
  const { state, setState, refresh, discardLoading } = useItemLoader(id);
  const [busy, setBusy] = useState<ItemBusy>(null);
  const [error, setError] = useState<ErrorDescription | null>(null);
  const path = { params: { path: { id } } };

  // 読み込み直したら、前の操作のエラー（競合など）は消す
  /** 前の操作のエラーを消し、アイテムを読み込み直します。 */
  const reload = useCallback(async () => {
    setError(null);
    await refresh();
  }, [refresh]);

  const item = state.type === 'loaded' ? state.item : null;

  /**
   * 操作を送り、結果をエラーの説明にします。
   * 続きの処理（読み込み直しなど）が終わるまで、処理中のままにします。
   *
   * @param kind - 操作の種類
   * @param send - 送る処理
   * @param then - 送れたときの続きの処理
   * @returns 操作の結果
   */
  const run = async (
    kind: ItemBusy,
    send: () => Promise<Response>,
    then: (data: unknown) => Promise<void> | void = () => undefined,
  ): Promise<ActionResult> => {
    setBusy(kind);
    setError(null);
    try {
      const response = await send();
      if (response.data === undefined) return { ok: false, error: describeApiError(apiErrorOf(response)) };
      await then(response.data);
      return { ok: true };
    } catch {
      return { ok: false, error: describeApiError(networkError()) };
    } finally {
      setBusy(null);
    }
  };

  /**
   * お気に入りを切り替えます。
   * 先に表示を変え、失敗したら戻します。
   */
  const toggleFavorite = () => {
    if (!item || busy) return;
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
    return run(
      'save',
      () =>
        api.PUT('/items/{id}/update', {
          ...path,
          // 画像はいまの並び順のまま送る（画像の差し替えはアイテム登録の画面で扱う）
          body: { ...attributes, images: item.images.map((image) => ({ image_id: image.id })), version: item.version },
        }),
      async () => {
        showToast('アイテムを保存しました');
        await reload();
      },
    );
  };

  /** アイテムを削除し、クローゼットへ戻ります。 */
  const remove = async () => {
    if (!item) return;
    const result = await run('remove', () =>
      api.DELETE('/items/{id}/delete', { ...path, body: { version: item.version } }),
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    showToast('アイテムを削除しました');
    router.replace('/closet');
  };

  /** 商品情報を取得し、アイテムの情報を上書きします。 */
  const fetchProduct = async () => {
    if (!item) return;
    const result = await run(
      'product',
      () => api.POST('/items/{id}/product/store', { ...path, body: { version: item.version } }),
      (data) => {
        setState({ type: 'loaded', item: data as Item });
        showToast('商品情報を取得しました');
      },
    );
    if (!result.ok) setError(result.error);
  };

  /** 商品情報の連携を解除し、読み込み直します。 */
  const unlinkProduct = async () => {
    if (!item) return;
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

  return { state, busy, error, reload, toggleFavorite, save, remove, fetchProduct, unlinkProduct };
}
