/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ExternalService } from '@cloop/shared';

import type { ProductSearcher } from '../../../domain/product/gateway/product-searcher';
import { ProductVo } from '../../../domain/product/valueobject/product-vo';
import type { Logger } from '../../../support/logging/logger';

/** 偽物の検索で「該当なし」にするキーワード（ローカルで product_not_found を確かめるため）。 */
export const STUB_NOT_FOUND_KEYWORD = '該当なし';

/**
 * 商品検索の偽物（ローカル・テスト用、楽天市場・Yahoo!ショッピングのキーが無いときに使う、#35）のクラスです。
 * 外部に送らず、キーワードから決まった商品を作ります。
 * キーワードに「該当なし」を含むときは null を返します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StubProductSearcher implements ProductSearcher {
  /**
   * コンストラクタです。
   *
   * @param service - 偽物にする外部サービス
   * @param logger - ロガー
   */
  constructor(
    readonly service: ExternalService,
    private readonly logger?: Logger,
  ) {}

  /**
   * {@inheritDoc ProductSearcher.searchFirst}
   */
  searchFirst(keyword: string): Promise<ProductVo | null> {
    this.logger?.info('product_search_stub', { service: this.service });
    if (keyword.includes(STUB_NOT_FOUND_KEYWORD)) return Promise.resolve(null);
    return Promise.resolve(
      new ProductVo({
        service: this.service,
        externalId: `stub-${this.service}`,
        productName: `${keyword}（商品検索の偽物）`,
        brand: null,
        price: 1980,
        shopName: '偽物のショップ',
        url: `https://example.test/${this.service}/items/stub`,
      }),
    );
  }
}
