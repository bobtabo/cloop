/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { randomUUID } from 'expo-crypto';
import { launchImageLibraryAsync } from 'expo-image-picker';

import type { RegistrationPhoto } from '../types';

/**
 * OS の写真の選択画面から、画像を選びます（写真のライブラリー全体を読む権限は求めません）。
 *
 * @param limit - 選べる枚数の上限
 * @returns 選んだ画像（選んだ順。やめたら空）
 */
export async function pickPhotos(limit: number): Promise<RegistrationPhoto[]> {
  if (limit <= 0) return [];
  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    orderedSelection: true,
    // 縮小・JPEG への変換はアップロードの前に行うため、ここでは元の画質のまま受け取る
    quality: 1,
    exif: false,
  });
  if (result.canceled) return [];
  // 上限を超えて選べた場合（端末によっては上限が効かない）は、受け取る側で超えた分を除いて案内する
  return result.assets.map((asset) => ({ id: randomUUID(), uri: asset.uri, width: asset.width, height: asset.height }));
}
