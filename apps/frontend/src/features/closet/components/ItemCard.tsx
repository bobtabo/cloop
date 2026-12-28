/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Category } from '@cloop/shared';
import Link from 'next/link';
import { useState } from 'react';

import { Icon } from '@/shared/components';

import type { ItemSummary } from '../types';

/**
 * クローゼットの一覧の 1 件のコンポーネントです。
 * 代表画像・名前・カテゴリー・お気に入りを出し、詳細へ移ります。
 *
 * @param props - 一覧の 1 件
 * @returns 描画する要素
 */
export function ItemCard({ item }: { item: ItemSummary }) {
  // 署名付き URL の期限切れなどで読み込めなければ、画像なしの表示にする
  const [failed, setFailed] = useState(false);
  return (
    <Link
      href={`/closet/item?id=${item.id}`}
      className="flex flex-col overflow-hidden rounded-lg border border-border-soft bg-surface shadow-card"
    >
      <span className="relative flex aspect-square items-center justify-center bg-photo-background">
        {item.image_url && !failed ? (
          // 署名付き URL をそのまま出すため、img 要素で出す
          <img
            src={item.image_url}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
            className="size-full object-cover"
          />
        ) : (
          <Icon name="shirt" size={40} />
        )}
        {item.is_favorite && (
          <span
            className="absolute top-1.5 right-1.5 rounded-full bg-surface-bright p-1 text-favorite"
            aria-label="お気に入り"
            role="img"
          >
            <Icon name="heart" size={16} fill="currentColor" />
          </span>
        )}
      </span>
      <span className="flex flex-col gap-0.5 px-2 py-1.5">
        <span className="line-clamp-2 text-md font-bold">{item.name}</span>
        <span className="text-xs text-text-muted">
          {Category.label(item.category)}
          {item.brand ? ` ・ ${item.brand}` : ''}
        </span>
      </span>
    </Link>
  );
}
