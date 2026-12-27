/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ExternalService } from '@cloop/shared';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { useMockStore } from '@/mocks/MockStore';
import { today } from '@/features/history/types/date';
import { productServices, searchProduct } from '@/mocks/productSearch';
import { useToast } from '@/shared/components';

import type { ItemEditInput } from '../types';

type DialogState = 'none' | 'menu' | 'confirmRemove' | 'edit';

/**
 * アイテム詳細画面のロジック（写真の切り替え・お気に入り・編集・削除・外部サービスの商品情報の取得）です。
 *
 * @param id - アイテム ID
 * @returns 画面の状態と操作
 */
export function useItemDetail(id: string) {
  const { items, favoriteItemIds, toggleFavorite, updateItem, removeItem } = useMockStore();
  const { showToast } = useToast();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [dialog, setDialog] = useState<DialogState>('none');

  const [searching, setSearching] = useState(false);
  // 検索中に画面を離れたら、結果を反映しない
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // 別のアイテムに移ったら、写真を 1 枚目に戻す（描画の中で戻し、effect での描画のやり直しを避ける）
  const [photoItemId, setPhotoItemId] = useState(id);
  if (photoItemId !== id) {
    setPhotoItemId(id);
    setPhotoIndex(0);
  }

  const item = items.find((entry) => entry.id === id);
  const photos = item?.detailImages ?? (item?.image ? [{ source: item.image }] : []);

  return {
    item,
    photos,
    photoIndex,
    setPhotoIndex,
    isFavorite: favoriteItemIds.includes(id),
    toggleFavorite: () => toggleFavorite(id),
    dialog,
    openMenu: () => setDialog('menu'),
    openEdit: () => setDialog('edit'),
    confirmRemove: () => setDialog('confirmRemove'),
    closeDialog: () => setDialog('none'),
    submitEdit: (input: ItemEditInput) => {
      updateItem(id, input);
      setDialog('none');
      showToast('アイテムを更新しました');
    },
    remove: () => {
      setDialog('none');
      removeItem(id);
      router.navigate('/closet');
      showToast('削除しました');
    },
    /** 商品ページを開く（モックの URL のため開かない。実装時は Linking.openURL で外部ブラウザに渡す） */
    openProductPage: () => showToast('モックでは商品ページを開けません'),
    searching,
    /** 検索先のサービス（検索中の表示に使う） */
    productServices: productServices.map(ExternalService.label).join('・'),
    /**
     * 外部サービスで商品を検索し、見つかった商品情報でアイテム情報をすべて上書きする（ユーザー判断。写真は変えない）。
     * 見つからない場合はアイテム情報を変えない
     */
    fetchProductInfo: async () => {
      if (!item || searching) return;
      setSearching(true);
      const result = await searchProduct(item);
      if (!mounted.current) return;
      setSearching(false);
      if (!result) {
        showToast('該当する商品が見つかりませんでした');
        return;
      }
      updateItem(id, { ...result.input, product: { ...result.product, fetchedAt: today() } });
      showToast(`${ExternalService.label(result.product.service)}の商品情報で更新しました`);
    },
    back: () => router.back(),
  };
}
