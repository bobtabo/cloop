/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ExternalService } from '@cloop/shared';
import { assign } from '../../../support/mappers/assign';

/** アイテムに紐付けた商品情報の列（item_products、#35）。 */
export type ItemProductFields = {
  itemId: number;
  service: ExternalService;
  /** 外部サービスの商品 ID。 */
  externalId: string;
  productName: string;
  /** 販売価格（円、取得時点で、購入価格とは限らない）。 */
  price: number | null;
  shopName: string | null;
  /** 商品ページの URL。 */
  url: string;
  fetchedAt: Date;
};

/**
 * アイテムに紐付けた商品情報（item_products の 1 行、1 アイテムに 1 つ）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemProduct {
  itemId!: number;
  service!: ExternalService;
  externalId!: string;
  productName!: string;
  price!: number | null;
  shopName!: string | null;
  url!: string;
  fetchedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: ItemProductFields) {
    assign(this, fields);
  }
}
