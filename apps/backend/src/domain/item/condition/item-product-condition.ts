/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ExternalService } from '@cloop/shared';

import type { ItemProductFields } from '../entity/item-product';
import { assign } from '../../../support/mappers/assign';

/**
 * アイテムに紐付けた商品情報（item_products）の検索条件クラスです。
 *
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemProductCondition {
  readonly itemId: number | null = null;
  readonly service: ExternalService | null = null;
  readonly externalId: string | null = null;
  readonly productName: string | null = null;
  readonly price: number | null = null;
  readonly shopName: string | null = null;
  readonly url: string | null = null;
  readonly fetchedAt: Date | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<ItemProductFields> = {}) {
    assign(this, fields);
  }
}
