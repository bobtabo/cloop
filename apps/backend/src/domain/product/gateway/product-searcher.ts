import type { ExternalService } from '@cloop/shared';

import type { ProductVo } from '../valueobject/product-vo';

/**
 * 外部サービスの商品検索（#35「商品検索 API 連携」。実装は楽天市場・Yahoo!ショッピング）。
 * 検索結果の 1 件目（各サービスの関連度順）を返し、該当がなければ null を返す。
 * 呼び出しの失敗・タイムアウト・応答の形の違いは ExternalServiceError（503）、呼び出しの制限の超過は 429 にする。
 */
export interface ProductSearcher {
  readonly service: ExternalService;
  searchFirst(keyword: string): Promise<ProductVo | null>;
}
