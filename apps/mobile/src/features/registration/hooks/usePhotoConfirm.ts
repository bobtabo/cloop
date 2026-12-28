/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { pickPhotos } from '../lib/pickPhotos';
import { MAX_PHOTOS } from '../types';
import { useRegistration } from './useRegistration';

/**
 * 画像の確認の画面のロジックです（表示する画像の切り替え・削除・追加・撮り直し・選び直し）。
 *
 * @returns 状態と操作
 */
export function usePhotoConfirm() {
  const registration = useRegistration();
  const { source, photos } = registration;
  const fromCamera = source === 'camera';
  const [activeId, setActiveId] = useState<string>();
  // 選択画面を開いているあいだに続けて押されても、一度だけ開く
  const picking = useRef(false);
  // 表示中の画像が削除された場合は先頭を表示する
  const active = photos.find((photo) => photo.id === activeId) ?? photos[0];

  /**
   * アルバムから画像を選びます（選んでいるあいだは、何もしません）。
   *
   * @param limit - 選べる枚数
   * @param apply - 選んだ画像を使う処理
   */
  const pick = async (limit: number, apply: (list: Awaited<ReturnType<typeof pickPhotos>>) => void) => {
    if (picking.current) return;
    picking.current = true;
    try {
      const list = await pickPhotos(limit);
      if (list.length > 0) apply(list);
    } finally {
      picking.current = false;
    }
  };

  return {
    photos,
    active,
    notice: registration.notice,
    select: setActiveId,
    canRemove: photos.length > 1,
    remove: registration.removePhoto,
    canAdd: photos.length < MAX_PHOTOS,
    /** 画像を追加する（撮影から始めたらカメラを、選択から始めたら OS の選択画面を開く） */
    add: () => {
      if (fromCamera) router.push({ pathname: '/items/new/camera', params: { mode: 'add' } });
      else void pick(MAX_PHOTOS - photos.length, registration.addPhotos);
    },
    title: fromCamera ? '撮影した画像を確認' : '選択した画像を確認',
    analyzeLabel: photos.length > 1 ? `${photos.length}枚の画像で解析する` : 'この画像で解析する',
    retakeLabel: fromCamera ? '撮り直す' : '別の画像を選択',
    fromCamera,
    /** 前の画面に戻ります。 */
    back: () => router.back(),
    /** 撮り直す（カメラの画面に戻る）・選び直す（OS の選択画面から選び直す） */
    retake: () => {
      if (fromCamera) router.back();
      else void pick(MAX_PHOTOS, (list) => registration.setPhotos('album', list));
    },
    /** 解析の画面に進みます。 */
    analyze: () => router.push('/items/new/analyzing'),
  };
}
