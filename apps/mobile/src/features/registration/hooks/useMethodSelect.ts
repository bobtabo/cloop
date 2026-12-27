/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';

/**
 * 登録方法の選択画面のロジックです。
 *
 * @returns 画面の操作
 */
export function useMethodSelect() {
  return {
    back: () => router.back(),
    openCamera: () => router.push('/items/new/camera'),
    openAlbum: () => router.push('/items/new/album'),
  };
}
