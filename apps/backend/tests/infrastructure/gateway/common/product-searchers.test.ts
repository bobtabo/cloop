/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { ExternalServiceError } from '../../../../src/errors/external-service-error';
import { MemoryStore } from '../../../../src/infrastructure/storage/memory/memory-store';
import type { ExternalFetch, ExternalFetchOptions } from '../../../../src/infrastructure/gateway/common/external-fetch';
import { captureLogger } from '../../../helpers/test-helpers';
import { ApiCallPacer } from '../../../../src/infrastructure/gateway/common/api-call-pacer';
import { RakutenProductSearcher } from '../../../../src/infrastructure/gateway/rakuten/rakuten-product-searcher';
import { YahooProductSearcher } from '../../../../src/infrastructure/gateway/yahoo/yahoo-product-searcher';

type Call = { url: URL; init: RequestInit; options: ExternalFetchOptions };

function fakeFetch(...responses: Response[]): { fetch: ExternalFetch; calls: Call[] } {
  const calls: Call[] = [];
  const fetch: ExternalFetch = async (input, init, options) => {
    await options.beforeAttempt?.();
    calls.push({ url: new URL(input), init, options });
    const next = responses.shift();
    if (!next) throw new Error('応答がありません');
    return next;
  };
  return { fetch, calls };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const pacer = () => new ApiCallPacer(new MemoryStore(), captureLogger().logger, () => Promise.resolve());

const rakuten = (fetch: ExternalFetch) =>
  new RakutenProductSearcher(
    { fetch, pacer: pacer() },
    { applicationId: 'app-1', accessKey: 'secret-key', origin: 'https://cloop.example.test', timeoutMs: 6000 },
  );

const yahoo = (fetch: ExternalFetch) =>
  new YahooProductSearcher({ fetch, pacer: pacer() }, { clientId: 'client-1', timeoutMs: 6000 });

describe('RakutenProductSearcher', () => {
  it('1 件目を正規化して返す（キーはヘッダー、アプリ ID はログで伏せる）', async () => {
    const { fetch, calls } = fakeFetch(
      json({
        count: 120,
        Items: [
          {
            itemName: 'ウール ニット セーター',
            itemCode: 'shop-a:10000123',
            itemPrice: 5980,
            shopName: 'ショップ A',
            itemUrl: 'https://item.rakuten.co.jp/shop-a/10000123/',
          },
        ],
      }),
    );
    const product = await rakuten(fetch).searchFirst('UNIQLO ニット トップス');
    expect(product).toEqual({
      service: 'rakuten',
      externalId: 'shop-a:10000123',
      productName: 'ウール ニット セーター',
      brand: null,
      price: 5980,
      shopName: 'ショップ A',
      url: 'https://item.rakuten.co.jp/shop-a/10000123/',
    });
    const [call] = calls;
    expect(call!.url.origin + call!.url.pathname).toBe(
      'https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701',
    );
    expect(call!.url.searchParams.get('keyword')).toBe('UNIQLO ニット トップス');
    expect(call!.url.searchParams.get('hits')).toBe('1');
    expect(call!.url.searchParams.get('formatVersion')).toBe('2');
    expect(call!.url.searchParams.has('accessKey')).toBe(false);
    expect(call!.init.headers).toMatchObject({ accessKey: 'secret-key', Origin: 'https://cloop.example.test' });
    expect(call!.options).toMatchObject({ service: 'rakuten', secretQueryParams: ['applicationId'] });
  });

  it('小文字の items も読む。0 件・400・404 は該当なし', async () => {
    const product = await rakuten(
      fakeFetch(json({ items: [{ itemName: 'a', itemCode: 'b', itemUrl: 'https://x.test/' }] })).fetch,
    ).searchFirst('a');
    expect(product).toMatchObject({ productName: 'a', price: null, shopName: null });
    expect(await rakuten(fakeFetch(json({ Items: [] })).fetch).searchFirst('a')).toBeNull();
    expect(await rakuten(fakeFetch(json({ error: 'wrong_parameter' }, 400)).fetch).searchFirst('a')).toBeNull();
    expect(await rakuten(fakeFetch(json({ error: 'not_found' }, 404)).fetch).searchFirst('a')).toBeNull();
  });

  it('キーの誤り（403）・形の違う応答は 503', async () => {
    await expect(
      rakuten(fakeFetch(json({ errors: { errorMessage: 'Invalid Access Key' } }, 403)).fetch).searchFirst('a'),
    ).rejects.toMatchObject({ kind: 'external_service' });
    await expect(rakuten(fakeFetch(json({ Items: 'x' })).fetch).searchFirst('a')).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
    await expect(
      rakuten(fakeFetch(json({ Items: [{ itemName: 'a' }] })).fetch).searchFirst('a'),
    ).rejects.toBeInstanceOf(ExternalServiceError);
  });
});

describe('YahooProductSearcher', () => {
  it('1 件目を正規化して返す（ブランド・ストア名は構造化された項目から。Client ID は URL に出さない）', async () => {
    const { fetch, calls } = fakeFetch(
      json({
        totalResultsAvailable: 10,
        hits: [
          {
            name: 'デニムパンツ ストレート',
            code: 'store-b_123',
            price: 7990,
            url: 'https://store.shopping.yahoo.co.jp/store-b/123.html',
            seller: { sellerId: 'store-b', name: 'ストア B' },
            brand: { id: 1, name: "Levi's" },
          },
        ],
      }),
    );
    expect(await yahoo(fetch).searchFirst('デニム')).toEqual({
      service: 'yahoo',
      externalId: 'store-b_123',
      productName: 'デニムパンツ ストレート',
      brand: "Levi's",
      price: 7990,
      shopName: 'ストア B',
      url: 'https://store.shopping.yahoo.co.jp/store-b/123.html',
    });
    const [call] = calls;
    expect(call!.url.searchParams.get('query')).toBe('デニム');
    expect(call!.url.searchParams.get('results')).toBe('1');
    expect(call!.url.toString()).not.toContain('client-1');
    expect(call!.init.headers).toMatchObject({ 'User-Agent': 'Yahoo AppID: client-1' });
  });

  it('0 件は該当なし、ブランドが空なら null、5xx 以外の失敗は 503', async () => {
    expect(await yahoo(fakeFetch(json({ hits: [] })).fetch).searchFirst('a')).toBeNull();
    const product = await yahoo(
      fakeFetch(json({ hits: [{ name: 'a', code: 'b', url: 'https://x.test/', brand: { name: '' } }] })).fetch,
    ).searchFirst('a');
    expect(product).toMatchObject({ brand: null, shopName: null });
    await expect(yahoo(fakeFetch(json({}, 401)).fetch).searchFirst('a')).rejects.toBeInstanceOf(ExternalServiceError);
  });
});

describe('呼び出しの間隔', () => {
  it('毎回の呼び出しの前に、アプリ ID ごとの枠を取る', async () => {
    const acquired: string[] = [];
    const pacer = { acquire: (service: string, id: string) => Promise.resolve(void acquired.push(`${service}:${id}`)) };
    const { fetch } = fakeFetch(json({ Items: [] }), json({ hits: [] }));
    await new RakutenProductSearcher(
      { fetch, pacer: pacer as unknown as ApiCallPacer },
      { applicationId: 'app-1', accessKey: 'k', origin: 'https://cloop.example.test', timeoutMs: 1 },
    ).searchFirst('a');
    await new YahooProductSearcher(
      { fetch, pacer: pacer as unknown as ApiCallPacer },
      { clientId: 'client-1', timeoutMs: 1 },
    ).searchFirst('a');
    expect(acquired).toEqual(['rakuten:app-1', 'yahoo:client-1']);
  });
});

describe('ApiCallPacer', () => {
  it('1 秒の枠にほかの呼び出しがあれば 1 回待ち、それでも空かなければ 429', async () => {
    const store = new MemoryStore();
    const waits: number[] = [];
    const paced = new ApiCallPacer(store, captureLogger().logger, (ms) => {
      waits.push(ms);
      return Promise.resolve();
    });
    await paced.acquire('rakuten', 'app-1');
    // 待っても枠が空かない（時計が進まない）ため 429
    await expect(paced.acquire('rakuten', 'app-1')).rejects.toMatchObject({ kind: 'rate_limited' });
    expect(waits).toEqual([1000]);
    // アプリ ID が違えば別の枠
    await paced.acquire('rakuten', 'app-2');
  });

  it('数え先が使えなければ、管理せずに呼ぶ（warn のログ）', async () => {
    const { logger, lines } = captureLogger();
    const paced = new ApiCallPacer({ hit: () => Promise.reject(new Error('down')) }, logger);
    await paced.acquire('yahoo', 'client-1');
    expect(lines).toContainEqual(expect.objectContaining({ level: 'warn', message: 'api_pace_unavailable' }));
  });
});
