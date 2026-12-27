/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMemoryTokenStore, type TokenStore } from '@cloop/api';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';

import { ToastProvider } from '@/shared/components';

import { SplashScreen } from '../../../src/features/auth/components/SplashScreen';
import {
  AuthSessionProvider,
  SESSION_EXPIRED_MESSAGE,
  useAuth,
  type AuthContextValue,
} from '../../../src/features/auth/hooks/AuthSessionProvider';
import { useSessionExpiry } from '../../../src/features/auth/hooks/useSessionExpiry';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: () => true }));

const BASE = 'https://api.test/api';

type Handler = (request: Request) => Response | Promise<Response>;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** パスごとに応答を決める fetch。送られたリクエストを記録する。 */
function fakeFetch(routes: Record<string, Handler>) {
  const requests: Request[] = [];
  const fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    requests.push(request.clone());
    const handler = routes[`${request.method} ${new URL(request.url).pathname.replace('/api', '')}`];
    return handler ? handler(request) : json(404, { message: 'not_found' });
  });
  return { fetch: fetch as unknown as typeof globalThis.fetch, requests };
}

let auth: AuthContextValue;
function Capture() {
  const value = useAuth();
  // テストから操作するため、描画のあとに取り出しておく
  useEffect(() => {
    auth = value;
  });
  return null;
}

function ExpiryHost() {
  useSessionExpiry();
  return null;
}

function renderWithAuth(fetch: typeof globalThis.fetch, tokenStore: TokenStore, children: ReactNode = null) {
  return render(
    <AuthSessionProvider baseUrl={BASE} fetch={fetch} tokenStore={tokenStore}>
      <ToastProvider>
        <Capture />
        {children}
      </ToastProvider>
    </AuthSessionProvider>,
  );
}

const ME = { login_provider: 'google', avatar_url: null };
const CREDENTIALS = { userId: 1, accessToken: 'jwt-1' };

describe('起動したときのログインの状態', () => {
  it('保存したユーザー ID と JWT を付けてログイン状態を確かめ、ログイン中にする', async () => {
    const { fetch, requests } = fakeFetch({ 'GET /auth/me': () => json(200, ME) });
    const tokenStore = createMemoryTokenStore(CREDENTIALS);
    await renderWithAuth(fetch, tokenStore);
    await waitFor(() => expect(auth.status).toBe('authenticated'));
    expect(requests[0]!.headers.get('Authorization')).toBe('Bearer jwt-1');
    expect(requests[0]!.headers.get('X-User-Id')).toBe('1');
  });

  it('JWT が無ければ、通信せずにログインしていない状態にする', async () => {
    const { fetch } = fakeFetch({});
    await renderWithAuth(fetch, createMemoryTokenStore());
    await waitFor(() => expect(auth.status).toBe('unauthenticated'));
    expect(fetch).not.toHaveBeenCalled();
    expect(auth.notice).toBeNull();
  });

  it('ログイン状態が無ければ、JWT を消してログインしていない状態にする（案内は出さない）', async () => {
    const { fetch } = fakeFetch({ 'GET /auth/me': () => json(401, { message: 'unauthenticated' }) });
    const tokenStore = createMemoryTokenStore(CREDENTIALS);
    await renderWithAuth(fetch, tokenStore);
    await waitFor(() => expect(auth.status).toBe('unauthenticated'));
    expect(tokenStore.get()).toBeNull();
    expect(auth.notice).toBeNull();
  });

  it('通信の失敗では確かめられなかった状態にし、JWT を残す', async () => {
    const { fetch } = fakeFetch({
      'GET /auth/me': () => {
        throw new TypeError('Network request failed');
      },
    });
    const tokenStore = createMemoryTokenStore(CREDENTIALS);
    await renderWithAuth(fetch, tokenStore);
    await waitFor(() => expect(auth.status).toBe('unavailable'));
    expect(tokenStore.get()).toEqual(CREDENTIALS);
  });
});

describe('起動画面', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('ログイン中ならホームへ進む', async () => {
    const { fetch } = fakeFetch({ 'GET /auth/me': () => json(200, ME) });
    await renderWithAuth(fetch, createMemoryTokenStore(CREDENTIALS), <SplashScreen />);
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
  });

  it('ログインしていなければ、タップでログイン画面へ進む', async () => {
    const { fetch } = fakeFetch({});
    await renderWithAuth(fetch, createMemoryTokenStore(), <SplashScreen />);
    await waitFor(() => expect(auth.status).toBe('unauthenticated'));
    await fireEvent.press(screen.getByRole('button', { name: 'Cloopをはじめる' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it('ログインの状態を確かめられなかったら、再試行できる', async () => {
    let up = false;
    const { fetch } = fakeFetch({
      'GET /auth/me': () => (up ? json(200, ME) : json(503, { message: 'service_unavailable' })),
    });
    await renderWithAuth(fetch, createMemoryTokenStore(CREDENTIALS), <SplashScreen />);
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/ログインの状態を確かめられませんでした/));

    up = true;
    await fireEvent.press(screen.getByRole('button', { name: '再試行' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
  });
});

describe('ログインが切れたとき', () => {
  it('使っている途中で 401 になったら、ログイン画面へ戻して案内を出す', async () => {
    let calls = 0;
    const { fetch } = fakeFetch({
      'GET /auth/me': () => (++calls === 1 ? json(200, ME) : json(401, { message: 'unauthenticated' })),
    });
    await renderWithAuth(fetch, createMemoryTokenStore(CREDENTIALS), <ExpiryHost />);
    await waitFor(() => expect(auth.status).toBe('authenticated'));

    await act(async () => {
      await auth.api.GET('/auth/me');
    });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(screen.getByText(SESSION_EXPIRED_MESSAGE)).toBeOnTheScreen();
    expect(auth.status).toBe('unauthenticated');
    expect(auth.notice).toBeNull();
  });
});

describe('ログイン・ログアウト', () => {
  it('signIn でユーザー ID と JWT を保存し、signOut で組を付けてログアウトして消す', async () => {
    const { fetch, requests } = fakeFetch({ 'POST /auth/logout': () => json(200, { message: 'SUCCESS' }) });
    const tokenStore = createMemoryTokenStore();
    await renderWithAuth(fetch, tokenStore);
    await waitFor(() => expect(auth.status).toBe('unauthenticated'));

    await act(() => auth.signIn(CREDENTIALS));
    expect(auth.status).toBe('authenticated');
    expect(tokenStore.get()).toEqual(CREDENTIALS);

    await act(() => auth.signOut());
    expect(auth.status).toBe('unauthenticated');
    expect(requests.at(-1)!.headers.get('Authorization')).toBe('Bearer jwt-1');
    expect(tokenStore.get()).toBeNull();
    expect(auth.notice).toBeNull();
  });
});
