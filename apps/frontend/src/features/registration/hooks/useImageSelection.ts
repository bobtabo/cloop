/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { createIdempotencyKey } from '@cloop/api';
import { useEffect, useRef, useState } from 'react';

import type { SelectedImage } from '../types';
import { MAX_IMAGES } from '../types/registration-flow';

/**
 * 登録する画像の選択（追加・削除・やり直し）と、プレビューの URL の解放を持ちます。
 * 選べる枚数の上限を超えた分は追加しません。
 *
 * @returns 選んだ画像と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useImageSelection() {
  const [images, setImages] = useState<SelectedImage[]>([]);
  // プレビューの URL は、使い終わったら解放する
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const urls = previews.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  /**
   * 画像のプレビューの URL を解放し、使い終わったものの一覧から外します。
   *
   * @param image - 外す画像
   */
  const release = (image: SelectedImage) => {
    URL.revokeObjectURL(image.previewUrl);
    previews.current.delete(image.previewUrl);
  };

  return {
    images,
    /**
     * 画像を追加します。
     *
     * @param files - 選んだファイル
     * @returns 追加した後の枚数と、上限を超えて追加しなかった分があったか
     */
    add: (files: readonly File[]) => {
      const room = MAX_IMAGES - images.length;
      const added = files.slice(0, Math.max(0, room)).map((file) => {
        const previewUrl = URL.createObjectURL(file);
        previews.current.add(previewUrl);
        return { id: createIdempotencyKey(), file, previewUrl };
      });
      setImages([...images, ...added]);
      return { count: images.length + added.length, overflow: files.length > room };
    },
    /**
     * 画像を外します。
     *
     * @param id - 外す画像の ID
     * @returns 外した後の枚数
     */
    remove: (id: string) => {
      const removed = images.find((image) => image.id === id);
      if (removed) release(removed);
      const rest = images.filter((image) => image.id !== id);
      setImages(rest);
      return rest.length;
    },
    /** 選んだ画像のプレビューの URL をすべて解放し、選択を空にします。 */
    clear: () => {
      for (const image of images) release(image);
      setImages([]);
    },
  };
}
