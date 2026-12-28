/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiError, apiErrorOf, describeApiError, type ErrorDescription, networkError } from '@cloop/api';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';

import { useApi } from '@/features/auth';
import { useToast } from '@/shared/components';

import type { ItemAttributes, ItemDetail } from '../types';

/** 詳細の読み込みの状態。 */
export type ItemDetailState =
  { type: 'loading' } | { type: 'error'; error: ApiError } | { type: 'loaded'; item: ItemDetail };

/** 処理中の操作（画面に重ねる読み込みの表示・ボタンを押せなくするのに使う）。 */
export type ItemBusy = 'favorite' | 'save' | 'remove' | 'product' | 'unlink' | null;

/** 開いているダイアログ。 */
export type ItemDialog = 'none' | 'menu' | 'edit' | 'confirmRemove' | 'confirmProduct' | 'confirmUnlink';

/** 操作の結果。 */
export type ActionResult = { ok: true } | { ok: false; error: ErrorDescription };

type Response = { data?: unknown; error?: unknown; response: globalThis.Response };

/**
 * 外部から受け取った商品ページの URL を、http・https のときだけ返します。
 *
 * @param url - 商品ページの URL
 * @returns 開いてよい URL（開けなければ null）
 */
export const safeProductUrl = (url: string): string | null => (/^https?:\/\//i.test(url) ? url : null);

/**
 * アイテム詳細の画面のロジックです。
 * お気に入り・編集・削除・商品情報の取得と解除を行います（#41）。
 * 編集・削除・商品情報の操作は、楽観排他ロックのバージョンを付けて送ります。
 * お気に入りはバージョンを使いません。
 *
 * @param id - アイテム ID
 * @returns 状態と操作
 */
export function useItemDetail(id: number) {
  const api = useApi();
  const { showToast } = useToast();
  const [state, setState] = useState<ItemDetailState>({ type: 'loading' });
  const [busy, setBusy] = useState<ItemBusy>(null);
  const [error, setError] = useState<ErrorDescription | null>(null);
  const [dialog, setDialog] = useState<ItemDialog>('none');
  const [photoIndex, setPhotoIndex] = useState(0);
  // 読み込みが重なったら、最後に始めた読み込みの結果だけを使う
  const generation = useRef({ current: 0 });
  const path = { params: { path: { id } } };

  const load = useCallback(async (): Promise<ItemDetailState> => {
    try {
      const response = await api.GET('/items/{id}', { params: { path: { id } } });
      return response.data ? { type: 'loaded', item: response.data } : { type: 'error', error: apiErrorOf(response) };
    } catch {
      return { type: 'error', error: networkError() };
    }
  }, [api, id]);

  const refresh = useCallback(async () => {
    const current = ++generation.current.current;
    const next = await load();
    if (current === generation.current.current) setState(next);
  }, [load]);

  // 読み込み直したら、前の操作のエラー（競合など）は消す
  const reload = useCallback(async () => {
    setError(null);
    await refresh();
  }, [refresh]);

  useEffect(() => {
    const loads = generation.current;
    void refresh();
    return () => {
      // 画面を離れたら、届いた結果を使わない
      loads.current++;
    };
  }, [refresh]);

  const item = state.type === 'loaded' ? state.item : null;
  // 画像が減ったら（編集・読み込み直し）、ある画像を出す
  const photos = item?.images ?? [];
  const shownIndex = photoIndex < photos.length ? photoIndex : 0;

  /**
   * 操作を送り、結果をエラーの説明にします。
   * 続きの処理（読み込み直しなど）が終わるまで、処理中のままにします。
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

  const toggleFavorite = () => {
    if (!item || busy) return;
    const next = !item.is_favorite;
    // 先に表示を変え、失敗したら戻す
    setState({ type: 'loaded', item: { ...item, is_favorite: next } });
    void run('favorite', () => api.PATCH('/items/{id}/favorite', { ...path, body: { is_favorite: next } })).then(
      (result) => {
        if (result.ok) {
          // 送っているあいだに始まった読み込みの結果は使わず（古い値で上書きしないように）、送った値を出す
          generation.current.current++;
          setState((previous) =>
            previous.type === 'loaded' ? { type: 'loaded', item: { ...previous.item, is_favorite: next } } : previous,
          );
          return;
        }
        setState((previous) =>
          previous.type === 'loaded' ? { type: 'loaded', item: { ...previous.item, is_favorite: !next } } : previous,
        );
        setError(result.error);
      },
    );
  };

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
        setDialog('none');
        showToast('アイテムを保存しました');
        await reload();
      },
    );
    // 競合したら、ダイアログを閉じたあとも最新の内容を読み込めるようにする
    if (!result.ok && result.error.action === 'reload') setError(result.error);
    return result;
  };

  const remove = async () => {
    if (!item) return;
    const result = await run('remove', () =>
      api.DELETE('/items/{id}/delete', { ...path, body: { version: item.version } }),
    );
    setDialog('none');
    if (!result.ok) {
      setError(result.error);
      return;
    }
    showToast('アイテムを削除しました');
    router.navigate('/closet');
  };

  const fetchProduct = async () => {
    if (!item) return;
    setDialog('none');
    const result = await run(
      'product',
      () => api.POST('/items/{id}/product/store', { ...path, body: { version: item.version } }),
      (data) => {
        // 送っているあいだに始まった読み込みの結果は使わない
        generation.current.current++;
        setState({ type: 'loaded', item: data as ItemDetail });
        showToast('商品情報を取得しました');
      },
    );
    if (!result.ok) setError(result.error);
  };

  const unlinkProduct = async () => {
    if (!item) return;
    setDialog('none');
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

  return {
    state,
    busy,
    error,
    reload: () => void reload(),
    photoIndex: shownIndex,
    setPhotoIndex,
    dialog,
    openMenu: () => setDialog('menu'),
    openEdit: () => setDialog('edit'),
    confirmRemove: () => setDialog('confirmRemove'),
    confirmProduct: () => setDialog('confirmProduct'),
    confirmUnlink: () => setDialog('confirmUnlink'),
    closeDialog: () => {
      if (!busy) setDialog('none');
    },
    toggleFavorite,
    save,
    remove: () => void remove(),
    fetchProduct: () => void fetchProduct(),
    unlinkProduct: () => void unlinkProduct(),
    /** 商品ページを、OS のブラウザーで開く（http・https のときだけ） */
    openProductPage: (url: string) => {
      const safe = safeProductUrl(url);
      if (safe) void Linking.openURL(safe);
    },
    back: () => router.back(),
  };
}

/** アイテム詳細の画面のロジックの戻り値。 */
export type ItemDetailModel = ReturnType<typeof useItemDetail>;
