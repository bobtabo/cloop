/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { createMemoryTokenStore, createSession, type UnauthenticatedEvent } from '../../src/client';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

type Handler = (request: Request) => Response | Promise<Response>;

/**
 * パスごとに応答を決める fetch。
 * 送られたリクエストを記録する。
 */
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
const CREDENTIALS = { userId: 1, accessToken: 'jwt-1' };
const ME = { login_provider: 'google', avatar_url: null };

function listen(session: ReturnType<typeof createSession>) {
  const events: UnauthenticatedEvent[] = [];
  session.subscribe((event) => events.push(event));
  return events;
}

describe('createSession', () => {
  describe('restore', () => {
    it('ログイン状態があれば authenticated', async () => {
      const { fetch, requests } = fakeFetch({ 'GET /auth/me': () => json(200, ME) });
      const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
      expect(await session.restore()).toBe('authenticated');
      expect(requests[0]!.credentials).toBe('include');
    });

    it('401 なら unauthenticated とし、案内を出さない知らせ（silent）を送る', async () => {
      const { fetch } = fakeFetch({ 'GET /auth/me': () => json(401, { message: 'unauthenticated' }) });
      const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
      const events = listen(session);
      expect(await session.restore()).toBe('unauthenticated');
      expect(events).toEqual(['silent']);
    });

    it('通信の失敗・5xx は unavailable（ログアウトにしない）', async () => {
      const failing = fakeFetch({
        'GET /auth/me': () => {
          throw new TypeError('Failed to fetch');
        },
      });
      expect(await createSession({ baseUrl: BASE, platform: 'web', fetch: failing.fetch }).restore()).toBe(
        'unavailable',
      );
      const down = fakeFetch({ 'GET /auth/me': () => json(503, {}) });
      expect(await createSession({ baseUrl: BASE, platform: 'web', fetch: down.fetch }).restore()).toBe('unavailable');
    });

    it('スマホで JWT が無ければ、通信せずに unauthenticated', async () => {
      const { fetch } = fakeFetch({});
      const session = createSession({ baseUrl: BASE, platform: 'native', fetch, tokenStore: createMemoryTokenStore() });
      expect(await session.restore()).toBe('unauthenticated');
      expect(fetch).not.toHaveBeenCalled();
    });

    it('トークンの保存領域を読めなければ、トークンを捨てずに unavailable', async () => {
      const { fetch } = fakeFetch({});
      const store = createMemoryTokenStore(CREDENTIALS);
      const clear = vi.spyOn(store, 'clear');
      vi.spyOn(store, 'get').mockRejectedValue(new Error('User interaction is not allowed.'));
      const session = createSession({ baseUrl: BASE, platform: 'native', fetch, tokenStore: store });
      const events = listen(session);
      expect(await session.restore()).toBe('unavailable');
      expect(fetch).not.toHaveBeenCalled();
      expect(clear).not.toHaveBeenCalled();
      expect(events).toEqual([]);
    });
  });

  it('使っている途中で 401 になったら、案内を出す知らせ（expired）を送る', async () => {
    const { fetch } = fakeFetch({ 'GET /settings': () => json(401, { message: 'unauthenticated' }) });
    const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
    const events = listen(session);
    await session.api.GET('/settings');
    expect(events).toEqual(['expired']);
  });

  it('登録を外したら知らせない', async () => {
    const { fetch } = fakeFetch({ 'GET /auth/me': () => json(401, {}) });
    const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
    const listener = vi.fn();
    session.subscribe(listener)();
    await session.restore();
    expect(listener).not.toHaveBeenCalled();
  });

  describe('signIn', () => {
    it('スマホはユーザー ID と JWT を保存する', async () => {
      const tokenStore = createMemoryTokenStore();
      const session = createSession({ baseUrl: BASE, platform: 'native', tokenStore });
      await session.signIn(CREDENTIALS);
      expect(tokenStore.get()).toEqual(CREDENTIALS);
    });

    it('Web は保存しない（クッキーで持つ）', async () => {
      const tokenStore = createMemoryTokenStore();
      const session = createSession({ baseUrl: BASE, platform: 'web', tokenStore });
      await session.signIn(null);
      expect(tokenStore.get()).toBeNull();
    });
  });

  describe('signOut', () => {
    it('スマホは JWT を付けてログアウトし、JWT を消す', async () => {
      const { fetch, requests } = fakeFetch({ 'POST /auth/logout': () => json(200, { message: 'SUCCESS' }) });
      const tokenStore = createMemoryTokenStore(CREDENTIALS);
      const session = createSession({ baseUrl: BASE, platform: 'native', fetch, tokenStore });
      await session.signOut();
      expect(requests[0]!.headers.get('Authorization')).toBe('Bearer jwt-1');
      expect(requests[0]!.headers.get('X-User-Id')).toBe('1');
      expect(tokenStore.get()).toBeNull();
    });

    it('Web はクッキーを送る', async () => {
      const { fetch, requests } = fakeFetch({ 'POST /auth/logout': () => json(200, { message: 'SUCCESS' }) });
      const session = createSession({ baseUrl: BASE, platform: 'web', fetch });
      await session.signOut();
      expect(requests[0]!.credentials).toBe('include');
    });

    it('API が失敗しても、JWT を消し、案内を出さない', async () => {
      const { fetch } = fakeFetch({
        'POST /auth/logout': () => {
          throw new TypeError('Failed to fetch');
        },
      });
      const tokenStore = createMemoryTokenStore(CREDENTIALS);
      const session = createSession({ baseUrl: BASE, platform: 'native', fetch, tokenStore });
      const events = listen(session);
      await session.signOut();
      expect(tokenStore.get()).toBeNull();
      expect(events).toEqual([]);
    });
  });
});
