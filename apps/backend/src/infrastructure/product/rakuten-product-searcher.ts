import type { ProductSearcher } from '../../domain/product/gateway/product-searcher';
import { ProductVo } from '../../domain/product/valueobject/product-vo';
import type { ExternalFetch } from '../external/external-fetch';
import type { ApiCallPacer } from './api-call-pacer';
import {
  invalidResponse,
  PRODUCT_COLUMN_LENGTHS,
  priceOrNull,
  readJson,
  textOrNull,
  truncate,
} from './product-response';

const SERVICE = 'rakuten';

/** 楽天市場商品検索 API（version 2026-07-01。接続先は openapi.rakuten.co.jp）。 */
export const RAKUTEN_ITEM_SEARCH_URL = 'https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701';

export type RakutenOptions = {
  applicationId: string;
  /** アクセスキー（秘密情報。ヘッダーで送る）。 */
  accessKey: string;
  /** アプリの登録で許可した Web サイト（Origin ヘッダーで送る。違うと 403）。 */
  origin: string;
  timeoutMs: number;
};

/** 楽天市場の商品検索（#35）。楽天市場はブランドの項目を持たないため、ブランドは null にする。 */
export class RakutenProductSearcher implements ProductSearcher {
  readonly service = SERVICE;

  constructor(
    private readonly deps: { fetch: ExternalFetch; pacer: ApiCallPacer },
    private readonly options: RakutenOptions,
    private readonly endpoint: string = RAKUTEN_ITEM_SEARCH_URL,
  ) {}

  async searchFirst(keyword: string): Promise<ProductVo | null> {
    const url = new URL(this.endpoint);
    url.search = new URLSearchParams({
      applicationId: this.options.applicationId,
      keyword,
      hits: '1',
      sort: 'standard',
      formatVersion: '2',
      elements: 'itemName,itemCode,itemPrice,shopName,itemUrl',
    }).toString();
    const response = await this.deps.fetch(
      url,
      { headers: { accessKey: this.options.accessKey, Origin: this.options.origin, Accept: 'application/json' } },
      {
        service: SERVICE,
        timeoutMs: this.options.timeoutMs,
        retries: 1,
        secretQueryParams: ['applicationId'],
        // 再試行もアプリ ID ごとの 1 秒に 1 回に数える
        beforeAttempt: () => this.deps.pacer.acquire(SERVICE, this.options.applicationId),
      },
    );
    // キーワードの条件に合わない（短すぎるなど）は、該当なしとして扱う
    if (response.status === 400 || response.status === 404) return null;
    if (!response.ok) throw invalidResponse(SERVICE, `status ${response.status}`);
    const body = await readJson(SERVICE, response);
    // 公式の例は items、実装の例には Items があるため、どちらも読む
    const items = body.items ?? body.Items;
    if (!Array.isArray(items)) throw invalidResponse(SERVICE, 'items is not an array');
    const [first] = items as unknown[];
    if (first === undefined) return null;
    if (typeof first !== 'object' || first === null) throw invalidResponse(SERVICE, 'item is not an object');
    return toProduct(first as Record<string, unknown>);
  }
}

function toProduct(item: Record<string, unknown>): ProductVo {
  const externalId = textOrNull(item.itemCode);
  const productName = textOrNull(item.itemName);
  const url = textOrNull(item.itemUrl);
  if (!externalId || !productName || !url) throw invalidResponse(SERVICE, 'itemCode・itemName・itemUrl がありません');
  if (url.length > PRODUCT_COLUMN_LENGTHS.url || externalId.length > PRODUCT_COLUMN_LENGTHS.externalId) {
    throw invalidResponse(SERVICE, 'itemCode・itemUrl が長すぎます');
  }
  const shopName = textOrNull(item.shopName);
  return new ProductVo({
    service: SERVICE,
    externalId,
    productName: truncate(productName, PRODUCT_COLUMN_LENGTHS.productName),
    brand: null,
    price: priceOrNull(item.itemPrice),
    shopName: shopName === null ? null : truncate(shopName, PRODUCT_COLUMN_LENGTHS.shopName),
    url,
  });
}
