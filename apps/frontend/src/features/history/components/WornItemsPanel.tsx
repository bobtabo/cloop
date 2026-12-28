/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Category } from '@cloop/shared';
import Link from 'next/link';

import { ItemThumb } from '@/features/closet';
import { Panel } from '@/shared/components';

import type { WearRecord } from '../types';

/**
 * 着用したアイテムのパネルのコンポーネントです。
 * クローゼットに残っているアイテムは、アイテムの詳細へ移れます。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WornItemsPanel({ record }: { record: WearRecord }) {
  return (
    <Panel title="着用アイテム" icon="shirt">
      <ul className="flex flex-col gap-1.5 pb-3">
        {record.items.map((item) => {
          const body = (
            <>
              <ItemThumb imageUrl={item.image_url} className="size-12" />
              <span className="flex flex-col">
                <span className="text-xs text-text-muted">{Category.label(item.item_category)}</span>
                <span className="font-bold">{item.item_name}</span>
                {item.is_deleted && <span className="text-xs text-text-muted">（クローゼットに無いアイテム）</span>}
              </span>
            </>
          );
          return (
            <li key={item.item_id}>
              {item.is_deleted ? (
                <span className="flex items-center gap-2">{body}</span>
              ) : (
                <Link href={`/closet/item?id=${item.item_id}`} className="flex items-center gap-2">
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
