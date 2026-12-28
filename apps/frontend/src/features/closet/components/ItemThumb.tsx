/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useState } from 'react';

import { Icon } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

type ItemThumbProps = {
  imageUrl?: string | null;
  className?: string;
};

/**
 * アイテムの代表画像のコンポーネントです。
 * 画像がない・読み込めないときは、服のアイコンを出します。
 *
 * @param props - 画像の URL・大きさなどのクラス
 * @returns 描画する要素
 */
export function ItemThumb({ imageUrl, className }: ItemThumbProps) {
  // 読み込めなかった URL を覚えておき、URL が新しくなったら（署名の更新など）もう一度読み込む
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = failedUrl !== null && failedUrl === imageUrl;
  const box = cx('shrink-0 rounded-md bg-photo-background', className);
  if (!imageUrl || failed) {
    return (
      <span className={cx(box, 'flex items-center justify-center text-text-muted')}>
        <Icon name="shirt" />
      </span>
    );
  }
  return (
    <img
      src={imageUrl}
      alt=""
      loading="lazy"
      onError={() => setFailedUrl(imageUrl)}
      className={cx(box, 'object-cover')}
    />
  );
}
