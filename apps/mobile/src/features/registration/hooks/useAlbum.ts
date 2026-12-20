import { router } from 'expo-router';
import { useState } from 'react';

import { mockAlbumPhotos } from '@/mocks/data';
import { useToast } from '@/shared/components';

import { useRegistration } from './useRegistration';

/** 一度に登録に使える画像の枚数 */
export const MAX_PHOTOS = 10;

const isAlbumPhoto = (id: string) => mockAlbumPhotos.some((photo) => photo.id === id);

/**
 * 画像の選択画面のロジック。アルバムはモックの画像を表示し、複数枚を選べる。
 * adding のときは確認画面の「＋」から開いた画像の追加で、撮影した画像は残したままアルバムの画像を選び直す。
 */
export function useAlbum(adding: boolean) {
  const registration = useRegistration();
  const { showToast } = useToast();
  // 選び直し・追加のときは、選択済みのアルバムの画像にチェックを付けておく
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    adding || registration.source === 'album'
      ? registration.photos.filter((photo) => isAlbumPhoto(photo.id)).map((photo) => photo.id)
      : [],
  );
  /** 撮影した画像（追加のときは残す） */
  const keptPhotos = adding ? registration.photos.filter((photo) => !isAlbumPhoto(photo.id)) : [];
  const limit = MAX_PHOTOS - keptPhotos.length;

  return {
    photos: mockAlbumPhotos,
    isSelected: (id: string) => selectedIds.includes(id),
    /** 選択した順に並べる。選択中の画像をもう一度タップすると解除する */
    toggle: (id: string) => {
      if (selectedIds.includes(id)) {
        setSelectedIds(selectedIds.filter((selectedId) => selectedId !== id));
      } else if (selectedIds.length >= limit) {
        showToast(`画像は${MAX_PHOTOS}枚まで選べます`);
      } else {
        setSelectedIds([...selectedIds, id]);
      }
    },
    selectedCount: selectedIds.length,
    back: () => router.back(),
    submit: () => {
      const selected = selectedIds.flatMap((id) => mockAlbumPhotos.filter((photo) => photo.id === id));
      if (selected.length === 0) return;
      if (adding) {
        registration.updatePhotos([...keptPhotos, ...selected]);
        router.back();
      } else {
        registration.setPhotos('album', selected);
        router.push('/items/new/confirm');
      }
    },
  };
}
