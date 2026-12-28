/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category, Color, DateString, Thickness } from '@cloop/shared';

import type { ItemAttributes } from '../../../domain/item/entity/item';

/**
 * 入力したアイテムの属性（リクエストから詰め替える、省略した項目は null）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemAttributesDto implements ItemAttributes {
  name = '';
  category: Category = 'tops';
  color: Color | null = null;
  pattern: string | null = null;
  material: string | null = null;
  thickness: Thickness | null = null;
  size: string | null = null;
  brand: string | null = null;
  purchasePrice: number | null = null;
  purchaseDate: DateString | null = null;
  purchaseShop: string | null = null;
  memo: string | null = null;
}
