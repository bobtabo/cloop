import { describe, expect, it, vi } from 'vitest';

import { errorMessageOf, errorMessages } from '../messages';
import {
  apiErrorOf,
  createApiClient,
  createIdempotencyKey,
  createMemoryTokenStore,
  groupFieldErrors,
  toApiError,
} from '.';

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

describe('createApiClient', () => {
  it('JWT を Authorization ヘッダーに付ける', async () => {
    const { fetch, requests } = mockFetch(() => json(200, { id: 1 }));
    const client = createApiClient({
      baseUrl: BASE,
      platform: 'native',
      tokenStore: createMemoryTokenStore({ accessToken: 'jwt-1' }),
      fetch,
    });
    const result = await client.GET('/auth/me');
    expect(result.response.status).toBe(200);
    expect(requests[0]?.url).toBe(`${BASE}/auth/me`);
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer jwt-1');
  });

  it('ログインには JWT を付けない', async () => {
    const { fetch, requests } = mockFetch(() => json(200, {}));
    const client = createApiClient({
      baseUrl: BASE,
      platform: 'native',
      tokenStore: createMemoryTokenStore({ accessToken: 'jwt-1' }),
      fetch,
    });
    await client.POST('/auth/login', {
      body: { provider: 'google', platform: 'ios', code: 'c', redirect_uri: 'cloop://cb' } as never,
    });
    expect(requests[0]?.headers.get('Authorization')).toBeNull();
  });

  it('401 ならリフレッシュして、元のリクエストを 1 回だけ送り直す（スマホは本文でリフレッシュトークンを送る）', async () => {
    const { fetch, requests } = mockFetch(async (request) => {
      if (request.url.endsWith('/auth/refresh')) {
        return json(200, { access_token: 'jwt-2', refresh_token: 'refresh-2' });
      }
      return request.headers.get('Authorization') === 'Bearer jwt-2' ? json(200, { ok: true }) : json(401, {});
    });
    const tokenStore = createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    const client = createApiClient({ baseUrl: BASE, platform: 'native', tokenStore, fetch });

    const result = await client.PUT('/settings/update', {
      body: { region: 'tokyo', temperature_tendency: 'normal', lifestyle: null, version: 1 },
    });

    expect(result.response.status).toBe(200);
    expect(requests.map((request) => new URL(request.url).pathname)).toEqual([
      '/api/settings/update',
      '/api/auth/refresh',
      '/api/settings/update',
    ]);
    expect(await requests[1]?.json()).toEqual({ refresh_token: 'refresh-1' });
    // 送り直しでも本文を送る
    expect(await requests[2]?.json()).toEqual(expect.objectContaining({ region: 'tokyo', version: 1 }));
    expect(await tokenStore.getRefreshToken()).toBe('refresh-2');
  });

  it('Web は、クッキーと X-Requested-With でリフレッシュする', async () => {
    const { fetch, requests } = mockFetch((request) =>
      request.url.endsWith('/auth/refresh')
        ? json(200, { access_token: 'jwt-2' })
        : request.headers.get('Authorization') === 'Bearer jwt-2'
          ? json(200, {})
          : json(401, {}),
    );
    const client = createApiClient({
      baseUrl: BASE,
      platform: 'web',
      tokenStore: createMemoryTokenStore({ accessToken: 'jwt-1' }),
      fetch,
    });
    await client.GET('/auth/me');
    const refresh = requests[1];
    expect(refresh?.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    expect(refresh?.credentials).toBe('include');
    expect(await refresh?.json()).toEqual({});
  });

  it('Web は、ログイン・リフレッシュ・ログアウトだけクッキーを送受信する', async () => {
    const { fetch, requests } = mockFetch(() => json(200, {}));
    const client = createApiClient({
      baseUrl: BASE,
      platform: 'web',
      tokenStore: createMemoryTokenStore({ accessToken: 'jwt-1' }),
      fetch,
    });
    await client.POST('/auth/login', {
      body: { provider: 'google', platform: 'web', code: 'c', redirect_uri: 'https://web.test/cb' } as never,
    });
    await client.POST('/auth/logout', { body: {} });
    await client.GET('/auth/me');
    expect(requests.map((request) => request.credentials)).toEqual(['include', 'include', 'same-origin']);
  });

  it('スマホは、クッキーを使わない', async () => {
    const { fetch, requests } = mockFetch(() => json(200, {}));
    const client = createApiClient({ baseUrl: BASE, platform: 'native', tokenStore: createMemoryTokenStore(), fetch });
    await client.POST('/auth/logout', { body: { refresh_token: 'r' } });
    expect(requests[0]?.credentials).toBe('same-origin');
  });

  it('同時に 401 になっても、リフレッシュは 1 回にまとめる', async () => {
    let refreshCount = 0;
    const { fetch } = mockFetch(async (request) => {
      if (request.url.endsWith('/auth/refresh')) {
        refreshCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 10));
        return json(200, { access_token: 'jwt-2', refresh_token: 'refresh-2' });
      }
      return request.headers.get('Authorization') === 'Bearer jwt-2' ? json(200, {}) : json(401, {});
    });
    const client = createApiClient({
      baseUrl: BASE,
      platform: 'native',
      tokenStore: createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' }),
      fetch,
    });
    const results = await Promise.all([client.GET('/auth/me'), client.GET('/settings'), client.GET('/providers')]);
    expect(results.map((result) => result.response.status)).toEqual([200, 200, 200]);
    expect(refreshCount).toBe(1);
  });

  it('401 が遅れて届いても、ほかのリクエストが取り直した JWT で送り直し、もう一度は取り直さない', async () => {
    let refreshCount = 0;
    let releaseSlow: () => void = () => {};
    const slowGate = new Promise<void>((resolve) => {
      releaseSlow = resolve;
    });
    const { fetch } = mockFetch(async (request) => {
      if (request.url.endsWith('/auth/refresh')) {
        refreshCount += 1;
        return json(200, { access_token: `jwt-${refreshCount + 1}`, refresh_token: `refresh-${refreshCount + 1}` });
      }
      if (request.headers.get('Authorization') !== 'Bearer jwt-1') {
        return json(200, {});
      }
      // 古い JWT の 2 つ目のリクエストは、1 つ目の取り直しが終わってから 401 を返す
      if (new URL(request.url).pathname.endsWith('/settings')) {
        await slowGate;
      }
      return json(401, {});
    });
    const client = createApiClient({
      baseUrl: BASE,
      platform: 'native',
      tokenStore: createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' }),
      fetch,
    });
    const slow = client.GET('/settings');
    const fast = await client.GET('/auth/me');
    releaseSlow();
    expect(fast.response.status).toBe(200);
    expect((await slow).response.status).toBe(200);
    expect(refreshCount).toBe(1);
  });

  it('リフレッシュも失敗したら、トークンを消して onUnauthenticated を呼ぶ', async () => {
    const { fetch, requests } = mockFetch(() => json(401, { message: 'unauthenticated' }));
    const tokenStore = createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    const onUnauthenticated = vi.fn();
    const client = createApiClient({ baseUrl: BASE, platform: 'native', tokenStore, fetch, onUnauthenticated });

    const result = await client.GET('/auth/me');

    expect(result.response.status).toBe(401);
    expect(apiErrorOf(result).message).toBe('unauthenticated');
    expect(requests).toHaveLength(2);
    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
    expect(await tokenStore.getAccessToken()).toBeNull();
  });

  it.each([
    ['通信の失敗', () => Promise.reject(new TypeError('network'))],
    ['429', () => json(429, { message: 'too_many_requests' })],
    ['503', () => json(503, { message: 'service_unavailable' })],
    ['応答の形の誤り', () => new Response('<html>', { status: 200 })],
    ['リフレッシュトークンの欠落', () => json(200, { access_token: 'jwt-2' })],
    ['リフレッシュトークンの型の誤り', () => json(200, { access_token: 'jwt-2', refresh_token: 123 })],
    ['空の JWT', () => json(200, { access_token: '', refresh_token: 'refresh-2' })],
  ])('自動のリフレッシュが一時的に失敗（%s）しても、ログアウトにしない', async (_, refreshResponse) => {
    const { fetch } = mockFetch((request) =>
      request.url.endsWith('/auth/refresh') ? refreshResponse() : json(401, { message: 'unauthenticated' }),
    );
    const tokenStore = createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    const onUnauthenticated = vi.fn();
    const client = createApiClient({ baseUrl: BASE, platform: 'native', tokenStore, fetch, onUnauthenticated });

    const result = await client.GET('/auth/me');

    expect(result.response.status).toBe(401);
    expect(onUnauthenticated).not.toHaveBeenCalled();
    expect(await tokenStore.getAccessToken()).toBe('jwt-1');
    expect(await tokenStore.getRefreshToken()).toBe('refresh-1');
    await expect(client.refresh()).resolves.toBe(false);
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it('refresh() で認証を拒否されたら、ログアウトにする', async () => {
    const { fetch } = mockFetch(() => json(401, { message: 'unauthenticated' }));
    const tokenStore = createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    const onUnauthenticated = vi.fn();
    const client = createApiClient({ baseUrl: BASE, platform: 'native', tokenStore, fetch, onUnauthenticated });
    await expect(client.refresh()).resolves.toBe(false);
    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
    expect(await tokenStore.getRefreshToken()).toBeNull();
  });

  it('リフレッシュトークンのないスマホは、リフレッシュを送らない', async () => {
    const { fetch, requests } = mockFetch(() => json(401, {}));
    const client = createApiClient({
      baseUrl: BASE,
      platform: 'native',
      tokenStore: createMemoryTokenStore({ accessToken: 'jwt-1' }),
      fetch,
    });
    await client.GET('/auth/me');
    expect(requests).toHaveLength(1);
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
