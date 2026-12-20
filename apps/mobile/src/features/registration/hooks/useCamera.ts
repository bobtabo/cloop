import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';

import { mockCameraPhoto } from '@/mocks/data';
import { useToast } from '@/shared/components';

import { useRegistration } from './useRegistration';

/** 撮影画面のロジック。カメラはモックで、撮影すると常にサンプル画像になる。 */
export function useCamera() {
  const { setPhoto } = useRegistration();
  const { showToast } = useToast();

  // 暗い背景の画面のため、表示中だけステータスバーの文字を白にする
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  return {
    /** ファインダーに映すサンプル画像 */
    preview: mockCameraPhoto,
    back: () => router.back(),
    shoot: () => {
      setPhoto('camera', mockCameraPhoto);
      router.push('/items/new/confirm');
    },
    openAlbum: () => router.replace('/items/new/album'),
    /** フラッシュ・カメラの切り替えはモックでは使えない */
    notSupported: () => showToast('モックでは使用できません'),
  };
}
