import { describe, expect, it, vi } from 'vitest';

import { createMemoryTokenStore, createSession, type UnauthenticatedEvent } from '.';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

type Handler = (request: Request) => Response | Promise<Response>;

/** パスごとに応答を決める fetch。送られたリクエストを記録する。 */
function fakeFetch(routes: Record<string, Handler>) {
  const requests: Request[] = [];
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    requests.push(request.clone());
    const handler = routes[`${request.method} ${new URL(request.url).pathname.replace('/api', '')}`];
    return handler ? handler(request) : json(404, { message: 'not_found' });
  });
  return { fetch: fetch as unknown as typeof globalThis.fetch, requests };
}

const BASE = 'https://api.example.test/api';

function listen(session: ReturnType<typeof createSession>) {
  const events: UnauthenticatedEvent[] = [];
  session.subscribe((event) => events.push(event));
  return events;
}

describe('createSession', () => {
  describe('refresh', () => {
    it('取り直せたら authenticated', async () => {
      const { fetch } = fakeFetch({ 'POST /auth/refresh': () => json(200, { access_token: 'jwt-1' }) });
      const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
      expect(await session.refresh()).toBe('authenticated');
    });

    it('拒否されたら unauthenticated とし、案内を出さない知らせ（silent）を送る', async () => {
      const { fetch } = fakeFetch({ 'POST /auth/refresh': () => json(401, { message: 'unauthenticated' }) });
      const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
      const events = listen(session);
      expect(await session.refresh()).toBe('unauthenticated');
      expect(events).toEqual(['silent']);
    });

    it('通信の失敗・5xx は unavailable（ログアウトにしない）', async () => {
      const failing = fakeFetch({
        'POST /auth/refresh': () => {
          throw new TypeError('Failed to fetch');
        },
      });
      expect(await createSession({ baseUrl: BASE, platform: 'web', fetch: failing.fetch }).refresh()).toBe(
        'unavailable',
      );
      const down = fakeFetch({ 'POST /auth/refresh': () => json(503, {}) });
      expect(await createSession({ baseUrl: BASE, platform: 'web', fetch: down.fetch }).refresh()).toBe('unavailable');
    });

    it('スマホでリフレッシュトークンが無ければ、通信せずに unauthenticated', async () => {
      const { fetch } = fakeFetch({});
      const session = createSession({ baseUrl: BASE, platform: 'native', fetch, tokenStore: createMemoryTokenStore() });
      expect(await session.refresh()).toBe('unauthenticated');
      expect(fetch).not.toHaveBeenCalled();
    });

    it('トークンの保存領域を読めなければ、トークンを捨てずに unavailable', async () => {
      const { fetch } = fakeFetch({});
      const store = createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
      const clear = vi.spyOn(store, 'clear');
      vi.spyOn(store, 'getRefreshToken').mockRejectedValue(new Error('User interaction is not allowed.'));
      const session = createSession({ baseUrl: BASE, platform: 'native', fetch, tokenStore: store });
      const events = listen(session);
      expect(await session.refresh()).toBe('unavailable');
      expect(fetch).not.toHaveBeenCalled();
      expect(clear).not.toHaveBeenCalled();
      expect(events).toEqual([]);
    });
  });

  it('使っている途中で 401 になり、取り直しも拒否されたら、案内を出す知らせ（expired）を送る', async () => {
    const { fetch } = fakeFetch({
      'POST /auth/refresh': () => json(401, {}),
      'GET /auth/me': () => json(401, { message: 'unauthenticated' }),
    });
    const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
    const events = listen(session);
    await session.signIn({ accessToken: 'jwt-1', refreshToken: null });
    await session.api.GET('/auth/me');
    expect(events).toEqual(['expired']);
  });

  it('登録を外したら知らせない', async () => {
    const { fetch } = fakeFetch({ 'POST /auth/refresh': () => json(401, {}) });
    const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
    const listener = vi.fn();
    session.subscribe(listener)();
    await session.refresh();
    expect(listener).not.toHaveBeenCalled();
  });

  describe('signIn', () => {
    it('スマホはリフレッシュトークンも保存する', async () => {
      const tokenStore = createMemoryTokenStore();
      const session = createSession({ baseUrl: BASE, platform: 'native', tokenStore });
      await session.signIn({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
      expect(tokenStore.getAccessToken()).toBe('jwt-1');
      expect(tokenStore.getRefreshToken()).toBe('refresh-1');
    });

    it('Web はリフレッシュトークンを持たない（クッキーで持つ）', async () => {
      const tokenStore = createMemoryTokenStore();
      const session = createSession({ baseUrl: BASE, platform: 'web', tokenStore });
      await session.signIn({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
      expect(tokenStore.getRefreshToken()).toBeNull();
    });
  });

  describe('signOut', () => {
    it('スマホはリフレッシュトークンを本文で送り、トークンを消す', async () => {
      const { fetch, requests } = fakeFetch({ 'POST /auth/logout': () => json(200, { message: 'SUCCESS' }) });
      const tokenStore = createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
      const session = createSession({ baseUrl: BASE, platform: 'native', fetch, tokenStore });
      await session.signOut();
      const logout = requests[0]!;
      expect(logout.headers.get('Authorization')).toBe('Bearer jwt-1');
      expect(await logout.json()).toEqual({ refresh_token: 'refresh-1' });
      expect(tokenStore.getAccessToken()).toBeNull();
      expect(tokenStore.getRefreshToken()).toBeNull();
    });

    it('Web はクッキーを送り、本文にリフレッシュトークンを入れない', async () => {
      const { fetch, requests } = fakeFetch({ 'POST /auth/logout': () => json(200, { message: 'SUCCESS' }) });
      const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
      await session.signIn({ accessToken: 'jwt-1', refreshToken: null });
      await session.signOut();
      expect(requests[0]!.credentials).toBe('include');
      expect(await requests[0]!.json()).toEqual({});
    });

    it('API が失敗しても、トークンを消し、案内を出さない', async () => {
      const { fetch } = fakeFetch({
        'POST /auth/logout': () => {
          throw new TypeError('Failed to fetch');
        },
      });
      const tokenStore = createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
      const session = createSession({ baseUrl: BASE, platform: 'native', fetch, tokenStore });
      const events = listen(session);
      await session.signOut();
      expect(tokenStore.getAccessToken()).toBeNull();
      expect(events).toEqual([]);
    });
  });
});
