/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useRef } from 'react';

import { pickPhotos } from '../lib/pickPhotos';
import { MAX_PHOTOS } from '../types';
import { useRegistration } from './useRegistration';

/**
 * 登録方法の選択の画面のロジックです。
 * 撮影はアプリのカメラの画面を、画像の選択は OS の写真の選択画面を開きます。
 *
 * @returns 状態と操作
 */
export function useMethodSelect() {
  const registration = useRegistration();
  // 選択画面を開いているあいだに続けて押されても、一度だけ開く
  const picking = useRef(false);

  return {
    notice: registration.notice,
    /** 前の画面に戻ります。 */
    back: () => router.back(),
    /** カメラの画面を開きます。 */
    openCamera: () => router.push('/items/new/camera'),
    /** アルバムから画像を選び、登録を始めます（選んでいるあいだは、何もしません）。 */
    openAlbum: async () => {
      if (picking.current) return;
      picking.current = true;
      try {
        const photos = await pickPhotos(MAX_PHOTOS);
        if (photos.length === 0) return;
        registration.setPhotos('album', photos);
        router.push('/items/new/confirm');
      } finally {
        picking.current = false;
      }
    },
  };
}
