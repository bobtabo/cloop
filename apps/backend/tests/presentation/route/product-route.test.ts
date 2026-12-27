/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import type { ProductSearcher } from '../../../src/domain/product/gateway/product-searcher';
import { ExternalServiceError } from '../../../src/errors/external-service-error';
import { ProductVo } from '../../../src/domain/product/valueobject/product-vo';
import { ItemCondition } from '../../../src/domain/item/condition/item-condition';
import { Item, type ItemAttributes } from '../../../src/domain/item/entity/item';
import { testApp } from '../../helpers/test-helpers';
import { memoryItemRepositories } from '../../helpers/item-fakes';

const NOW = new Date('2026-12-26T10:00:00+09:00');

const ATTRIBUTES: ItemAttributes = {
  name: '',
  category: 'tops',
  color: null,
  pattern: null,
  material: null,
  thickness: null,
  size: null,
  brand: null,
  purchasePrice: null,
  purchaseDate: null,
  purchaseShop: null,
  memo: null,
};

/** 決まった結果を返す検索（キーワードを記録する）。 */
class FakeSearcher implements ProductSearcher {
  readonly keywords: string[] = [];
  constructor(
    readonly service: 'rakuten' | 'yahoo',
    public result: ProductVo | null | Error,
  ) {}

  searchFirst(keyword: string) {
    this.keywords.push(keyword);
    return this.result instanceof Error ? Promise.reject(this.result) : Promise.resolve(this.result);
  }
}

const yahooProduct = new ProductVo({
  service: 'yahoo',
  externalId: 'store_1',
  productName: 'ウールニット クルーネック',
  brand: 'BRAND Y',
  price: 6990,
  shopName: 'ストア Y',
  url: 'https://store.shopping.yahoo.co.jp/y/1.html',
});

const rakutenProduct = new ProductVo({ ...yahooProduct, service: 'rakuten', brand: null, externalId: 'shop:1' });

async function setup(rakuten: ProductVo | null | Error = null, yahoo: ProductVo | null | Error = yahooProduct) {
  const repositories = memoryItemRepositories();
  const searchers = [new FakeSearcher('rakuten', rakuten), new FakeSearcher('yahoo', yahoo)];
  const { app } = testApp({ ...repositories, productSearchers: searchers, now: () => NOW });
  await repositories.items.create(
    Item.create(1, { ...ATTRIBUTES, name: 'ニット', category: 'tops', brand: '古いブランド' }, NOW),
  );
  const call = (path: string, method: string, body: unknown, user = '1') =>
    app.request(`/api/items/1/product/${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Test-User': user },
      body: JSON.stringify(body),
    });
  return { call, searchers, ...repositories };
}

describe('POST /items/{id}/product/store', () => {
  it('楽天市場になければ Yahoo!ショッピングの 1 件目を紐付け、アイテム名・ブランドを上書きする', async () => {
    const { call, searchers, itemProducts } = await setup();
    const res = await call('store', 'POST', { version: 0 });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      id: 1,
      name: 'ウールニット クルーネック',
      brand: 'BRAND Y',
      version: 1,
      product: {
        service: 'yahoo',
        product_name: 'ウールニット クルーネック',
        price: 6990,
        shop_name: 'ストア Y',
        url: 'https://store.shopping.yahoo.co.jp/y/1.html',
        fetched_at: '2026-12-26T10:00:00+09:00',
      },
    });
    expect(searchers.map((s) => s.keywords)).toEqual([
      ['古いブランド ニット トップス'],
      ['古いブランド ニット トップス'],
    ]);
    expect(itemProducts.rows.get(1)).toMatchObject({ externalId: 'store_1' });
  });

  it('楽天市場で見つかれば Yahoo!ショッピングは呼ばない。ブランドが取れなければ元のブランドのまま', async () => {
    const { call, searchers } = await setup(rakutenProduct);
    const res = await call('store', 'POST', { version: 0 });
    expect(await res.json()).toMatchObject({ brand: '古いブランド', product: { service: 'rakuten' } });
    expect(searchers[1]!.keywords).toHaveLength(0);
  });

  it('取得し直すと上書きする', async () => {
    const { call, searchers, itemProducts } = await setup(rakutenProduct);
    await call('store', 'POST', { version: 0 });
    searchers[0]!.result = null;
    const res = await call('store', 'POST', { version: 1 });
    expect(await res.json()).toMatchObject({ product: { service: 'yahoo' }, version: 2 });
    expect(itemProducts.rows.size).toBe(1);
  });

  it('どちらにもなければ 404 product_not_found で、アイテムを変えない', async () => {
    const { call } = await setup(null, null);
    const res = await call('store', 'POST', { version: 0 });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ message: 'product_not_found' });
    expect((await call('store', 'POST', { version: 0 })).status).toBe(404);
  });

  it('外部の失敗は 503・制限の超過は 429 で、アイテムを変えない', async () => {
    const unavailable = await setup(new ExternalServiceError('rakuten'));
    expect((await unavailable.call('store', 'POST', { version: 0 })).status).toBe(503);
    expect((await unavailable.items.findById(new ItemCondition({ id: 1, userId: 1 })))?.version).toBe(0);
    const limited = await setup(new ExternalServiceError('rakuten', { rateLimited: true }));
    const res = await limited.call('store', 'POST', { version: 0 });
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ message: 'too_many_requests' });
  });

  it('version の違いは 409、ほかのユーザーのアイテムは 404（外部 API を呼ばない）', async () => {
    const { call, searchers, itemProducts } = await setup();
    expect((await call('store', 'POST', { version: 5 })).status).toBe(409);
    expect(itemProducts.rows.size).toBe(0);
    searchers.forEach((s) => (s.keywords.length = 0));
    expect((await call('store', 'POST', { version: 0 }, '2')).status).toBe(404);
    expect(searchers[0]!.keywords).toHaveLength(0);
  });
});

describe('DELETE /items/{id}/product/delete', () => {
  it('紐付けを消す（アイテム名・ブランドは元に戻さない）。紐付けていなければ 404', async () => {
    const { call, itemProducts } = await setup();
    await call('store', 'POST', { version: 0 });
    expect((await call('delete', 'DELETE', { version: 0 })).status).toBe(409);
    const res = await call('delete', 'DELETE', { version: 1 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: 'SUCCESS' });
    expect(itemProducts.rows.size).toBe(0);
    expect((await call('delete', 'DELETE', { version: 2 })).status).toBe(404);
  });
});
