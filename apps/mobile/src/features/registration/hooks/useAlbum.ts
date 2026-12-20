import { router } from 'expo-router';
import { useState } from 'react';

import { mockAlbumPhotos } from '@/mocks/data';

import { useRegistration } from './useRegistration';

/** 画像の選択画面のロジック。アルバムはモックの画像を表示する。 */
export function useAlbum() {
  const registration = useRegistration();
  // アルバムに戻ってきたときは、前に選んだ画像を選択済みにしておく
  const [selectedId, setSelectedId] = useState(
    registration.source === 'album' ? registration.photo?.id : undefined,
  );
  const selected = mockAlbumPhotos.find((photo) => photo.id === selectedId);

  return {
    photos: mockAlbumPhotos,
    selectedId,
    /** 1 枚だけ選ぶ。選択中の画像をもう一度タップすると解除する */
    toggle: (id: string) => setSelectedId((current) => (current === id ? undefined : id)),
    selectedCount: selected ? 1 : 0,
    back: () => router.back(),
    submit: () => {
      if (!selected) return;
      registration.setPhoto('album', selected);
      router.push('/items/new/confirm');
    },
  };
}
