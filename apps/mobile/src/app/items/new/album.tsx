/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useLocalSearchParams } from 'expo-router';

import { AlbumScreen } from '@/features/registration';

/**
 * アルバムから画像を選ぶ画面のルートです。
 *
 * mode=add は、確認画面の「＋」から開いた画像の追加です。
 *
 * @returns 描画する要素
 */
export default function AlbumRoute() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  return <AlbumScreen adding={mode === 'add'} />;
}
