/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Category, Color, Thickness } from '@cloop/shared';

import { Panel } from '@/shared/components';

import type { Item } from '../types';
import { ItemAttribute } from './ItemAttribute';

/**
 * アイテムの属性・着用の集計・メモのパネルのコンポーネントです。
 *
 * @param props - アイテム
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ItemInfoPanel({ item }: { item: Item }) {
  return (
    <Panel title="アイテム情報" icon="shirt">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 pb-2 text-md">
        <ItemAttribute label="カテゴリー" value={Category.label(item.category)} />
        <ItemAttribute label="カラー" value={item.color ? Color.label(item.color) : null} />
        <ItemAttribute label="ブランド" value={item.brand} />
        <ItemAttribute
          label="購入価格"
          value={
            item.purchase_price === null || item.purchase_price === undefined
              ? null
              : `${item.purchase_price.toLocaleString('ja-JP')} 円`
          }
        />
        <ItemAttribute label="購入日" value={item.purchase_date} />
        <ItemAttribute label="柄" value={item.pattern} />
        <ItemAttribute label="素材" value={item.material} />
        <ItemAttribute label="生地の厚さ" value={item.thickness ? Thickness.label(item.thickness) : null} />
        <ItemAttribute label="サイズ" value={item.size} />
        <ItemAttribute label="購入ショップ" value={item.purchase_shop} />
        <ItemAttribute label="着用回数" value={`${item.wear_count} 回`} />
        <ItemAttribute label="最終着用日" value={item.last_worn_on} />
      </dl>
      {item.memo && <p className="pb-2 text-md whitespace-pre-wrap">{item.memo}</p>}
    </Panel>
  );
}
