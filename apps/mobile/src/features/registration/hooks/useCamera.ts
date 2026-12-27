/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, useRef } from 'react';

import { mockCameraPhoto } from '@/mocks/data';
import { useToast } from '@/shared/components';

import { useRegistration } from './useRegistration';

let shotSequence = 0;

/**
 * 撮影画面のロジックです。カメラはモックで、撮影すると常にサンプル画像になります。
 *
 * adding のときは確認画面の「＋」から開いた画像の追加で、撮影した画像を加えて確認画面に戻ります。
 *
 * @param adding - 確認画面からの画像の追加か
 * @returns 画面の状態と操作
 */
export function useCamera(adding: boolean) {
  const { photos, setPhotos, updatePhotos } = useRegistration();
  const { showToast } = useToast();
  // 画面が切り替わる前に続けてシャッターを押されても、1 枚だけ撮影する
  const shot = useRef(false);

  // 暗い背景の画面のため、表示中だけステータスバーの文字を白にする
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      shot.current = false;
      return () => setStatusBarStyle('dark');
    }, []),
  );

  return {
    /** ファインダーに映すサンプル画像 */
    preview: mockCameraPhoto,
    back: () => router.back(),
    shoot: () => {
      if (shot.current) return;
      shot.current = true;
      const photo = { ...mockCameraPhoto, id: `camera-${++shotSequence}` };
      if (adding) {
        updatePhotos([...photos, photo]);
        router.back();
      } else {
        setPhotos('camera', [photo]);
        router.push('/items/new/confirm');
      }
    },
    openAlbum: () => router.replace({ pathname: '/items/new/album', params: adding ? { mode: 'add' } : {} }),
    /** フラッシュ・カメラの切り替えはモックでは使えない */
    notSupported: () => showToast('モックでは使用できません'),
  };
}
