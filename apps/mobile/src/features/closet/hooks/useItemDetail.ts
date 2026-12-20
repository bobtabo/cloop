import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { useMockStore } from '@/mocks/MockStore';
import { useToast } from '@/shared/components';

import type { ItemInput } from '../types';

type DialogState = 'none' | 'menu' | 'confirmRemove' | 'edit';

/** アイテム詳細画面のロジック（写真の切り替え・お気に入り・編集・削除・コーデに使う）。 */
export function useItemDetail(id: string) {
  const { items, favoriteItemIds, toggleFavorite, updateItem, removeItem } = useMockStore();
  const { showToast } = useToast();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [dialog, setDialog] = useState<DialogState>('none');

  useEffect(() => setPhotoIndex(0), [id]);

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
    submitEdit: (input: ItemInput) => {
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
    suggestOutfitWithItem: () => router.push({ pathname: '/outfit', params: { index: '0', itemId: id } }),
    back: () => router.back(),
  };
}
