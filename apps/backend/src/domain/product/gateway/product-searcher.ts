/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ExternalService } from '@cloop/shared';

import type { ProductVo } from '../valueobject/product-vo';

/**
 * 外部サービスの商品検索のインターフェースです（#35「商品検索 API 連携」、実装は楽天市場・Yahoo!ショッピング）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ProductSearcher {
  readonly service: ExternalService;
  /**
   * 商品を検索し、検索結果の 1 件目（各サービスの関連度順）を返します。
   *
   * @param keyword - 検索キーワード
   * @returns 正規化した商品。
   * 該当がなければ null
   * @throws ExternalServiceError 呼び出しの失敗・タイムアウト・応答の形の違い（503）、呼び出しの制限の超過（429）
   */
  searchFirst(keyword: string): Promise<ProductVo | null>;
}
