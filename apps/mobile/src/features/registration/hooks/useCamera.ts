/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type CameraView, useCameraPermissions } from 'expo-camera';
import { randomUUID } from 'expo-crypto';
import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';

import { useToast } from '@/shared/components';
import { useAppActive } from '@/shared/hooks/useAppActive';

import { pickPhotos } from '../lib/pickPhotos';
import { MAX_PHOTOS } from '../types';
import { useRegistration } from './useRegistration';

/**
 * カメラの画面のロジックです（撮影・フラッシュ・カメラの切り替え・画像の選択への切り替え）。
 *
 * @param adding - 画像の確認から、画像を追加するために開いたか
 * @returns 状態と操作
 */
export function useCamera(adding: boolean) {
  const registration = useRegistration();
  const { showToast } = useToast();
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  // 撮影に使うカメラ（描画に使うため ref ではなく状態で持つ）
  const [view, setView] = useState<CameraView | null>(null);
  const [ready, setReady] = useState(false);
  const [flash, setFlash] = useState(false);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  // 画面が切り替わる前に続けてシャッターを押されても、1 枚だけ撮影する
  const shot = useRef(false);
  // 写真の選択画面を開いているあいだに続けて押されても、一度だけ開く
  const picking = useRef(false);
  // 表示中か（離れたらカメラを外し、離れたあとに届いた撮影・選択の結果は使わない）
  const [focused, setFocused] = useState(false);
  const visible = useRef(false);

  // 設定でカメラを許可してアプリに戻ったときに、許可の状態を取り直す（画面のフォーカスは変わらないため）
  useAppActive(() => void getPermission());

  useFocusEffect(
    useCallback(() => {
      // 暗い背景の画面のため、表示中だけステータスバーの文字を白にする
      setStatusBarStyle('light');
      shot.current = false;
      visible.current = true;
      setFocused(true);
      // ほかの画面から戻ったときも、許可の状態を取り直す
      void getPermission();
      return () => {
        setStatusBarStyle('dark');
        visible.current = false;
        setFocused(false);
        setReady(false);
      };
    }, [getPermission]),
  );

  /**
   * 撮影・選択した画像を、追加なら足して戻り、そうでなければ登録を始め直して確認に進みます。
   *
   * @param source - 画像の取り方（カメラ・アルバム）
   * @param photos - 画像
   */
  const applyPhotos = (source: 'camera' | 'album', photos: Awaited<ReturnType<typeof pickPhotos>>) => {
    if (adding) {
      registration.addPhotos(photos);
      router.back();
      return;
    }
    registration.setPhotos(source, photos);
    if (source === 'camera') router.push('/items/new/confirm');
    else router.replace('/items/new/confirm');
  };

  return {
    /** カメラを受け取る（CameraView の ref に渡す） */
    setCameraView: setView,
    /** 表示中か（表示中だけカメラを動かす、カメラのプレビューは 1 つだけ動かせるため） */
    focused,
    /** カメラの許可（まだ分からなければ null） */
    permission,
    requestPermission,
    /** カメラの準備ができたことにします。 */
    onReady: () => setReady(true),
    ready,
    flash,
    /** フラッシュを使うかを切り替えます。 */
    toggleFlash: () => setFlash((value) => !value),
    facing,
    /** 前と後ろのカメラを切り替えます。 */
    toggleFacing: () => setFacing((value) => (value === 'back' ? 'front' : 'back')),
    /** 前の画面に戻ります。 */
    back: () => router.back(),
    /** 写真を撮ります（撮っているあいだ・準備ができていないときは、何もしません）。 */
    shoot: async () => {
      if (shot.current || !view || !ready) return;
      shot.current = true;
      try {
        // 縮小・JPEG への変換はアップロードの前に行う、位置情報などの EXIF は受け取らない
        const picture = await view.takePictureAsync({ quality: 1, exif: false });
        if (!visible.current) return;
        applyPhotos('camera', [{ id: randomUUID(), uri: picture.uri, width: picture.width, height: picture.height }]);
      } catch {
        shot.current = false;
        showToast('撮影できませんでした。もう一度お試しください');
      }
    },
    /** アルバムから画像を選びます（選んでいるあいだは、何もしません）。 */
    openAlbum: async () => {
      if (picking.current) return;
      picking.current = true;
      try {
        const photos = await pickPhotos(adding ? MAX_PHOTOS - registration.photos.length : MAX_PHOTOS);
        if (photos.length > 0 && visible.current) applyPhotos('album', photos);
      } finally {
        picking.current = false;
      }
    },
  };
}
