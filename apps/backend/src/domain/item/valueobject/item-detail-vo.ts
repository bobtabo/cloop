/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category, Color, DateString, Thickness } from '@cloop/shared';
import { assign } from '../../../support/mappers/assign';
import type { ItemProductVo } from './item-product-vo';

/**
 * アイテムの詳細（詳細・登録の応答、画像は表示用の URL、商品情報・着用の集計を含む）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemDetailVo {
  readonly id!: number;
  readonly name!: string;
  readonly category!: Category;
  readonly color!: Color | null;
  readonly pattern!: string | null;
  readonly material!: string | null;
  readonly thickness!: Thickness | null;
  readonly size!: string | null;
  readonly brand!: string | null;
  readonly purchasePrice!: number | null;
  readonly purchaseDate!: DateString | null;
  readonly purchaseShop!: string | null;
  readonly memo!: string | null;
  readonly isFavorite!: boolean;
  /** 表示順（先頭が代表画像）。 */
  readonly images!: readonly { id: number; url: string }[];
  readonly product!: ItemProductVo | null;
  /** 最終着用日（着用履歴から集計）。 */
  readonly lastWornOn!: DateString | null;
  readonly wearCount!: number;
  readonly version!: number;
  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<ItemDetailVo, never>) {
    assign(this, fields);
  }
}
