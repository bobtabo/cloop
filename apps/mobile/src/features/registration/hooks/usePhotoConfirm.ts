import { router } from 'expo-router';
import { useState } from 'react';

import { MAX_PHOTOS } from './useAlbum';
import { useRegistration } from './useRegistration';

/** 撮影・選択した画像の確認画面のロジック。複数の画像を切り替えて確認し、追加・削除できる。 */
export function usePhotoConfirm() {
  const { source, photos, removePhoto } = useRegistration();
  const fromCamera = source === 'camera';
  const [activeId, setActiveId] = useState<string>();
  // 表示中の画像が削除された場合は先頭を表示する
  const active = photos.find((photo) => photo.id === activeId) ?? photos[0];

  return {
    photos,
    active,
    select: setActiveId,
    canRemove: photos.length > 1,
    remove: removePhoto,
    canAdd: photos.length < MAX_PHOTOS,
    /** 画像を追加する（登録を始めた方法の画面を、追加として開く） */
    add: () =>
      router.push({ pathname: fromCamera ? '/items/new/camera' : '/items/new/album', params: { mode: 'add' } }),
    title: fromCamera ? '撮影した画像を確認' : '選択した画像を確認',
    analyzeLabel: photos.length > 1 ? `${photos.length}枚の画像で解析する` : 'この画像で解析する',
    retakeLabel: fromCamera ? '撮り直す' : '別の画像を選択',
    fromCamera,
    back: () => router.back(),
    /** 撮り直す・選び直す（撮影・選択の画面に戻る） */
    retake: () => router.back(),
    analyze: () => router.push('/items/new/analyzing'),
  };
}
