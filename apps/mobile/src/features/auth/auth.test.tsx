import { createMemoryTokenStore, type TokenStore } from '@cloop/api';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';

import { ToastProvider } from '@/shared/components';

import { SplashScreen } from './components/SplashScreen';
import {
  AuthSessionProvider,
  SESSION_EXPIRED_MESSAGE,
  useAuth,
  type AuthContextValue,
} from './hooks/AuthSessionProvider';
import { useSessionExpiry } from './hooks/useSessionExpiry';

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

describe('起動したときのログインの状態', () => {
  it('保存したリフレッシュトークンを本文で送って取り直し、新しいトークンを保存する', async () => {
    const { fetch, requests } = fakeFetch({
      'POST /auth/refresh': () => json(200, { access_token: 'jwt-2', refresh_token: 'refresh-2' }),
    });
    const tokenStore = createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    await renderWithAuth(fetch, tokenStore);
    await waitFor(() => expect(auth.status).toBe('authenticated'));
    expect(await requests[0]!.json()).toEqual({ refresh_token: 'refresh-1' });
    expect(tokenStore.getRefreshToken()).toBe('refresh-2');
  });

  it('リフレッシュトークンが無ければ、通信せずにログインしていない状態にする', async () => {
    const { fetch } = fakeFetch({});
    await renderWithAuth(fetch, createMemoryTokenStore());
    await waitFor(() => expect(auth.status).toBe('unauthenticated'));
    expect(fetch).not.toHaveBeenCalled();
    expect(auth.notice).toBeNull();
  });

  it('通信の失敗では確かめられなかった状態にし、トークンを残す', async () => {
    const { fetch } = fakeFetch({
      'POST /auth/refresh': () => {
        throw new TypeError('Network request failed');
      },
    });
    const tokenStore = createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    await renderWithAuth(fetch, tokenStore);
    await waitFor(() => expect(auth.status).toBe('unavailable'));
    expect(tokenStore.getRefreshToken()).toBe('refresh-1');
  });
});

describe('起動画面', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('ログイン中ならホームへ進む', async () => {
    const { fetch } = fakeFetch({
      'POST /auth/refresh': () => json(200, { access_token: 'jwt-2', refresh_token: 'refresh-2' }),
    });
    await renderWithAuth(
      fetch,
      createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' }),
      <SplashScreen />,
    );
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
      'POST /auth/refresh': () =>
        up
          ? json(200, { access_token: 'jwt-2', refresh_token: 'refresh-2' })
          : json(503, { message: 'service_unavailable' }),
    });
    await renderWithAuth(
      fetch,
      createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' }),
      <SplashScreen />,
    );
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
  it('取り直しも拒否されたら、ログイン画面へ戻して案内を出す', async () => {
    let refreshes = 0;
    const { fetch } = fakeFetch({
      'POST /auth/refresh': () =>
        ++refreshes === 1 ? json(200, { access_token: 'jwt-2', refresh_token: 'refresh-2' }) : json(401, {}),
      'GET /auth/me': () => json(401, { message: 'unauthenticated' }),
    });
    await renderWithAuth(
      fetch,
      createMemoryTokenStore({ accessToken: 'jwt-1', refreshToken: 'refresh-1' }),
      <ExpiryHost />,
    );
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
  it('signIn でトークンを保存し、signOut でリフレッシュトークンを本文で送って消す', async () => {
    const { fetch, requests } = fakeFetch({ 'POST /auth/logout': () => json(200, { message: 'SUCCESS' }) });
    const tokenStore = createMemoryTokenStore();
    await renderWithAuth(fetch, tokenStore);
    await waitFor(() => expect(auth.status).toBe('unauthenticated'));

    await act(() => auth.signIn({ accessToken: 'jwt-1', refreshToken: 'refresh-1' }));
    expect(auth.status).toBe('authenticated');
    expect(tokenStore.getRefreshToken()).toBe('refresh-1');

    await act(() => auth.signOut());
    expect(auth.status).toBe('unauthenticated');
    expect(await requests.at(-1)!.json()).toEqual({ refresh_token: 'refresh-1' });
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(auth.notice).toBeNull();
  });
});
