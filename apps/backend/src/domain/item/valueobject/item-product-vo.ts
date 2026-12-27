/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ExternalService } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/**
 * 詳細に載せる商品情報（紐付けた商品の、表示する項目だけ）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemProductVo {
  readonly service!: ExternalService;
  readonly productName!: string;
  readonly price!: number | null;
  readonly shopName!: string | null;
  /** 商品ページの URL。 */
  readonly url!: string;
  readonly fetchedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<ItemProductVo, never>) {
    assign(this, fields);
  }
}
