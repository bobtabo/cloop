/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { errorMessageOf, errorMessages } from '../../src/messages';
import {
  apiErrorOf,
  createApiClient,
  createIdempotencyKey,
  createMemoryTokenStore,
  groupFieldErrors,
  toApiError,
} from '../../src/client';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

type Handler = (request: Request) => Response | Promise<Response>;

/** 送られたリクエストを記録する fetch。 */
function mockFetch(handler: Handler) {
  const requests: Request[] = [];
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    requests.push(request.clone());
    return handler(request);
  });
  return { fetch: fetch as unknown as typeof globalThis.fetch, requests };
}

const BASE = 'https://api.example.test/api';
const CREDENTIALS = { userId: 1, accessToken: 'jwt-1' };

describe('createApiClient', () => {
  it('スマホは、保存した JWT を Authorization ヘッダーに、ユーザー ID を X-User-Id に付け、クッキーは使わない', async () => {
    const { fetch, requests } = mockFetch(() => json(200, { id: 1 }));
    const client = createApiClient({
      baseUrl: BASE,
      platform: 'native',
      tokenStore: createMemoryTokenStore(CREDENTIALS),
      fetch,
    });
    const result = await client.GET('/auth/me');
    expect(result.response.status).toBe(200);
    expect(requests[0]?.url).toBe(`${BASE}/auth/me`);
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer jwt-1');
    expect(requests[0]?.headers.get('X-User-Id')).toBe('1');
    expect(requests[0]?.credentials).not.toBe('include');
  });

  it('ログインには JWT・ユーザー ID を付けない', async () => {
    const { fetch, requests } = mockFetch(() => json(200, {}));
    const client = createApiClient({
      baseUrl: BASE,
      platform: 'native',
      tokenStore: createMemoryTokenStore(CREDENTIALS),
      fetch,
    });
    await client.POST('/auth/login', {
      body: { provider: 'google', platform: 'ios', code: 'c', redirect_uri: 'cloop://cb' } as never,
    });
    expect(requests[0]?.headers.get('Authorization')).toBeNull();
    expect(requests[0]?.headers.get('X-User-Id')).toBeNull();
  });

  it('Web は、すべてのリクエストでクッキーを送り、X-Requested-With を付ける（JWT は付けない）', async () => {
    const { fetch, requests } = mockFetch(() => json(200, {}));
    const client = createApiClient({ baseUrl: BASE, platform: 'web', fetch });
    await client.GET('/auth/me');
    await client.POST('/auth/logout');
    for (const request of requests) {
      expect(request.credentials).toBe('include');
      expect(request.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
      expect(request.headers.get('Authorization')).toBeNull();
      expect(request.headers.get('X-User-Id')).toBeNull();
    }
  });

  it('401 なら、保存した JWT を消して onUnauthenticated を呼ぶ（送り直さない）', async () => {
    const { fetch, requests } = mockFetch(() => json(401, { message: 'unauthenticated' }));
    const tokenStore = createMemoryTokenStore(CREDENTIALS);
    const onUnauthenticated = vi.fn();
    const client = createApiClient({ baseUrl: BASE, platform: 'native', tokenStore, fetch, onUnauthenticated });
    const result = await client.GET('/auth/me');
    expect(result.response.status).toBe(401);
    expect(apiErrorOf(result).message).toBe('unauthenticated');
    expect(requests).toHaveLength(1);
    expect(tokenStore.get()).toBeNull();
    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('ログインの 401 では、ログアウトにしない', async () => {
    const { fetch } = mockFetch(() => json(401, { message: 'unauthenticated' }));
    const onUnauthenticated = vi.fn();
    const client = createApiClient({ baseUrl: BASE, platform: 'web', fetch, onUnauthenticated });
    await client.POST('/auth/login', {
      body: { provider: 'google', platform: 'web', code: 'c', redirect_uri: 'https://web/cb' } as never,
    });
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it('冪等キーのヘッダーを送れる', async () => {
    const { fetch, requests } = mockFetch(() => json(200, {}));
    const client = createApiClient({ baseUrl: BASE, platform: 'native', tokenStore: createMemoryTokenStore(), fetch });
    const key = createIdempotencyKey();
    await client.POST('/wear-records/store', {
      params: { header: { 'Idempotency-Key': key } },
      body: { worn_on: '2026-12-24', region: 'tokyo', item_ids: [1] },
    });
    expect(requests[0]?.headers.get('Idempotency-Key')).toBe(key);
  });
});

describe('エラーの取り出し', () => {
  it('エラーの値と項目ごとの違反を取り出す', () => {
    const error = toApiError(400, {
      message: 'validation_error',
      errors: [
        { field: 'items[0].name', code: 'too_long' },
        { field: 'items[0].name', code: 'invalid_format' },
        { field: 'items[1].category', code: 'required' },
        { bad: true },
      ],
    });
    expect(error.message).toBe('validation_error');
    expect(groupFieldErrors(error.errors)).toEqual({
      'items[0].name': ['too_long', 'invalid_format'],
      'items[1].category': ['required'],
    });
  });

  it('形が違う応答・通信の失敗は、ステータスに応じた値にする', () => {
    expect(toApiError(502, '<html>')).toEqual({ status: 502, message: 'internal_server_error', errors: [] });
    expect(toApiError(400, null).message).toBe('bad_request');
    expect(toApiError(401, null).message).toBe('unauthenticated');
    expect(toApiError(404, {}).message).toBe('not_found');
    expect(toApiError(429, '').message).toBe('too_many_requests');
    expect(toApiError(503, null).message).toBe('service_unavailable');
    expect(toApiError(418, null).message).toBe('unknown_error');
    expect(errorMessageOf(toApiError(404, null).message, 404)).toBe(errorMessages.not_found);
    expect(errorMessageOf(toApiError(418, null).message, 418)).toBe(errorMessages.internal_server_error);
    expect(toApiError(0, undefined).message).toBe('network_error');
  });
});

describe('createIdempotencyKey', () => {
  it('UUID v4 の形で、毎回違うキーを作る', () => {
    const a = createIdempotencyKey();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(createIdempotencyKey()).not.toBe(a);
  });

  it('randomUUID がない実行環境でも作れる', () => {
    const original = globalThis.crypto;
    const getRandomValues = original.getRandomValues.bind(original);
    vi.stubGlobal('crypto', { getRandomValues });
    try {
      expect(createIdempotencyKey()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
