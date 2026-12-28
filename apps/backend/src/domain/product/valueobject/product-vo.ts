/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ExternalService } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/**
 * 外部サービスで見つけた商品（サービスごとの応答を正規化したもの、#35）の値オブジェクトクラスです。
 * サービス固有の項目は持ちません。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ProductVo {
  readonly service!: ExternalService;
  /** 外部サービスの商品 ID。 */
  readonly externalId!: string;
  readonly productName!: string;
  /** ブランド（構造化された項目で取れたときだけ、楽天市場は持たない）。 */
  readonly brand!: string | null;
  /** 販売価格（円、取得時点）。 */
  readonly price!: number | null;
  readonly shopName!: string | null;
  /** 商品ページの URL。 */
  readonly url!: string;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<ProductVo, never>) {
    assign(this, fields);
  }
}
