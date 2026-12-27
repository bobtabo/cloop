/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { mockAlbumPhotos } from '@/mocks/data';
import { useToast } from '@/shared/components';

import { useRegistration } from './useRegistration';

/** 一度に登録に使える画像の枚数 */
export const MAX_PHOTOS = 10;

/**
 * アルバムの画像かを判定します。
 *
 * @param id - 画像 ID
 * @returns アルバムの画像なら true
 */
const isAlbumPhoto = (id: string) => mockAlbumPhotos.some((photo) => photo.id === id);

/**
 * 画像の選択画面のロジックです。アルバムはモックの画像を表示し、複数枚を選べます。
 *
 * adding のときは確認画面の「＋」から開いた画像の追加で、撮影した画像は残したまま、アルバムの画像を選び直します。
 *
 * @param adding - 確認画面からの画像の追加か
 * @returns 画面の状態と操作
 */
export function useAlbum(adding: boolean) {
  const registration = useRegistration();
  const { showToast } = useToast();
  const { photos, source } = registration;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // 画面が切り替わる前に続けてタップされても、一度だけ確定する
  const submitted = useRef(false);

  // 表示されるたびに、選択済みのアルバムの画像にチェックを付け直す（選び直し・追加のとき）。
  // 確認画面で画像を削除・追加してから戻ってきた場合も、現在の画像に合わせる
  useFocusEffect(
    useCallback(() => {
      setSelectedIds(
        adding || source === 'album' ? photos.filter((photo) => isAlbumPhoto(photo.id)).map((photo) => photo.id) : [],
      );
    }, [adding, source, photos]),
  );

  // 選択を確定すると画像が変わり上の処理が再び動くため、確定済みの印は表示されたときだけ戻す
  useFocusEffect(
    useCallback(() => {
      submitted.current = false;
    }, []),
  );

  /** 撮影した画像の枚数（追加のときは残すため、選べる枚数から除く） */
  const cameraCount = adding ? photos.filter((photo) => !isAlbumPhoto(photo.id)).length : 0;
  const limit = MAX_PHOTOS - cameraCount;

  return {
    photos: mockAlbumPhotos,
    /** アルバムに画像が 1 枚も無い */
    isEmpty: mockAlbumPhotos.length === 0,
    /** 画像が無いときは撮影に切り替える（画像の追加のときは、追加のまま切り替える） */
    openCamera: () => router.replace({ pathname: '/items/new/camera', params: adding ? { mode: 'add' } : {} }),
    isSelected: (id: string) => selectedIds.includes(id),
    /** 選択した順に並べる。選択中の画像をもう一度タップすると解除する */
    toggle: (id: string) => {
      if (selectedIds.includes(id)) {
        setSelectedIds(selectedIds.filter((selectedId) => selectedId !== id));
      } else if (selectedIds.length >= limit) {
        showToast(`画像は${MAX_PHOTOS}枚まで選べます`);
      } else {
        setSelectedIds([...selectedIds, id]);
      }
    },
    selectedCount: selectedIds.length,
    back: () => router.back(),
    submit: () => {
      const selected = selectedIds.flatMap((id) => mockAlbumPhotos.filter((photo) => photo.id === id));
      if (selected.length === 0 || submitted.current) return;
      submitted.current = true;
      if (adding) {
        // 今の画像は並び順を保ったまま、チェックを外したアルバムの画像だけ除き、新しく選んだ画像を後ろに足す
        const kept = photos.filter((photo) => !isAlbumPhoto(photo.id) || selectedIds.includes(photo.id));
        const added = selected.filter((photo) => !photos.some((current) => current.id === photo.id));
        registration.updatePhotos([...kept, ...added]);
        router.back();
      } else {
        registration.setPhotos('album', selected);
        router.push('/items/new/confirm');
      }
    },
  };
}
