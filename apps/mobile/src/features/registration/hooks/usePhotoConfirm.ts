import { router } from 'expo-router';

import { useRegistration } from './useRegistration';

/** 撮影・選択した画像の確認画面のロジック。 */
export function usePhotoConfirm() {
  const { source, photo } = useRegistration();
  const fromCamera = source === 'camera';

  return {
    photo,
    title: fromCamera ? '撮影した画像を確認' : '選択した画像を確認',
    retakeLabel: fromCamera ? '撮り直す' : '別の画像を選択',
    fromCamera,
    back: () => router.back(),
    /** 撮り直す・選び直す（撮影・選択の画面に戻る） */
    retake: () => router.back(),
    analyze: () => router.push('/items/new/analyzing'),
  };
}
