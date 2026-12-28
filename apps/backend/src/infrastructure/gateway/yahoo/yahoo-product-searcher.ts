/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ProductSearcher } from '../../../domain/product/gateway/product-searcher';
import { ProductVo } from '../../../domain/product/valueobject/product-vo';
import type { ExternalFetch } from '../common/external-fetch';
import type { ApiCallPacer } from '../common/api-call-pacer';
import {
  invalidResponse,
  PRODUCT_COLUMN_LENGTHS,
  priceOrNull,
  readJson,
  textOrNull,
  truncate,
} from '../common/product-response';

const SERVICE = 'yahoo';

/** Yahoo!ショッピングの商品検索 API（v3）。 */
export const YAHOO_ITEM_SEARCH_URL = 'https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch';

export type YahooOptions = {
  /**
   * Client ID（アプリケーション ID）。
   * URL に出さず、User-Agent ヘッダーで送る。
   */
  clientId: string;
  timeoutMs: number;
};

/**
 * Yahoo!ショッピングの商品検索のクラスです（#35）。
 * ブランドは構造化された項目（brand.name）から取ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class YahooProductSearcher implements ProductSearcher {
  readonly service = SERVICE;

  /**
   * コンストラクタです。
   *
   * @param deps - 外部 API の呼び出し・呼び出しの間隔の管理
   * @param options - Client ID・タイムアウト
   * @param endpoint - 商品検索 API の URL
   */
  constructor(
    private readonly deps: { fetch: ExternalFetch; pacer: ApiCallPacer },
    private readonly options: YahooOptions,
    private readonly endpoint: string = YAHOO_ITEM_SEARCH_URL,
  ) {}

  /**
   * {@inheritDoc ProductSearcher.searchFirst}
   */
  async searchFirst(keyword: string): Promise<ProductVo | null> {
    const url = new URL(this.endpoint);
    url.search = new URLSearchParams({ query: keyword, results: '1' }).toString();
    const response = await this.deps.fetch(
      url,
      { headers: { 'User-Agent': `Yahoo AppID: ${this.options.clientId}`, Accept: 'application/json' } },
      {
        service: SERVICE,
        timeoutMs: this.options.timeoutMs,
        retries: 1,
        // 再試行もアプリ ID ごとの 1 秒に 1 回に数える
        beforeAttempt: () => this.deps.pacer.acquire(SERVICE, this.options.clientId),
      },
    );
    if (response.status === 400) return null;
    if (!response.ok) throw invalidResponse(SERVICE, `status ${response.status}`);
    const body = await readJson(SERVICE, response);
    if (!Array.isArray(body.hits)) throw invalidResponse(SERVICE, 'hits is not an array');
    const [first] = body.hits as unknown[];
    if (first === undefined) return null;
    if (typeof first !== 'object' || first === null) throw invalidResponse(SERVICE, 'hit is not an object');
    return toProduct(first as Record<string, unknown>);
  }
}

/**
 * オブジェクトの name の項目を取り出します。
 *
 * @param value - 値
 * @returns 名前。
 * 無ければ null
 */
const nameOf = (value: unknown): string | null =>
  typeof value === 'object' && value !== null ? textOrNull((value as { name?: unknown }).name) : null;

/**
 * Yahoo!ショッピングの商品を、正規化した商品にします。
 *
 * @param hit - 応答の商品
 * @returns 正規化した商品
 * @throws ExternalServiceError 必須の項目が無い・長すぎるとき
 */
function toProduct(hit: Record<string, unknown>): ProductVo {
  const externalId = textOrNull(hit.code);
  const productName = textOrNull(hit.name);
  const url = textOrNull(hit.url);
  if (!externalId || !productName || !url) throw invalidResponse(SERVICE, 'code・name・url がありません');
  if (url.length > PRODUCT_COLUMN_LENGTHS.url || externalId.length > PRODUCT_COLUMN_LENGTHS.externalId) {
    throw invalidResponse(SERVICE, 'code・url が長すぎます');
  }
  const shopName = nameOf(hit.seller);
  return new ProductVo({
    service: SERVICE,
    externalId,
    productName: truncate(productName, PRODUCT_COLUMN_LENGTHS.productName),
    brand: nameOf(hit.brand),
    price: priceOrNull(hit.price),
    shopName: shopName === null ? null : truncate(shopName, PRODUCT_COLUMN_LENGTHS.shopName),
    url,
  });
}
