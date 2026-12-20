import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';

import { mockCameraPhoto } from '@/mocks/data';
import { useToast } from '@/shared/components';

import { useRegistration } from './useRegistration';

let shotSequence = 0;

/**
 * 撮影画面のロジック。カメラはモックで、撮影すると常にサンプル画像になる。
 * adding のときは確認画面の「＋」から開いた画像の追加で、撮影した画像を加えて確認画面に戻る。
 */
export function useCamera(adding: boolean) {
  const { photos, setPhotos, updatePhotos } = useRegistration();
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
      const shot = { ...mockCameraPhoto, id: `camera-${++shotSequence}` };
      if (adding) {
        updatePhotos([...photos, shot]);
        router.back();
      } else {
        setPhotos('camera', [shot]);
        router.push('/items/new/confirm');
      }
    },
    openAlbum: () => router.replace({ pathname: '/items/new/album', params: adding ? { mode: 'add' } : {} }),
    /** フラッシュ・カメラの切り替えはモックでは使えない */
    notSupported: () => showToast('モックでは使用できません'),
  };
}
