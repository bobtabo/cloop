/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/shared/components';

import { LoginScreen } from '../../../src/features/auth/components/LoginScreen';
import { LogoutButton } from '../../../src/features/auth/components/LogoutButton';
import { RequireAuth } from '../../../src/features/auth/components/RequireAuth';
import {
  AuthProvider,
  SESSION_EXPIRED_MESSAGE,
  useAuth,
  type AuthContextValue,
} from '../../../src/features/auth/hooks/AuthProvider';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/home' }));

const BASE = 'https://api.test/api';

type Handler = (request: Request) => Response | Promise<Response>;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** パスごとに応答を決める fetch。送られたリクエストを記録する。 */
function fakeFetch(routes: Record<string, Handler>) {
  const requests: Request[] = [];
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    requests.push(request);
    const path = new URL(request.url).pathname.replace('/api', '');
    const handler = routes[`${request.method} ${path}`];
    if (!handler) return json(404, { message: 'not_found' });
    return handler(request);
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
  return <p data-testid="status">{value.status}</p>;
}

function renderWithAuth(fetch: typeof globalThis.fetch, children: ReactNode = null) {
  return render(
    <AuthProvider baseUrl={BASE} fetch={fetch}>
      <ToastProvider>
        <Capture />
        {children}
      </ToastProvider>
    </AuthProvider>,
  );
}

const status = () => screen.getByTestId('status').textContent;

beforeEach(() => {
  router.replace.mockReset();
});

const ME = { login_provider: 'google', avatar_url: null };

/** 1 回目（開いたときの確認）は成功し、2 回目からは 401 を返す。 */
function expiresAfterRestore(): Handler {
  let calls = 0;
  return () => (++calls === 1 ? json(200, ME) : json(401, { message: 'unauthenticated' }));
}

describe('ページを開いたときのログインの状態', () => {
  it('クッキーのログイン状態を確かめられたらログイン中にする', async () => {
    const { fetch, requests } = fakeFetch({ 'GET /auth/me': () => json(200, ME) });
    renderWithAuth(fetch);
    expect(status()).toBe('restoring');
    await waitFor(() => expect(status()).toBe('authenticated'));

    const me = requests[0]!;
    expect(me.credentials).toBe('include');
    expect(me.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
  });

  it('ログイン状態が無ければ、案内を出さずにログインしていない状態にする', async () => {
    const { fetch } = fakeFetch({ 'GET /auth/me': () => json(401, { message: 'unauthenticated' }) });
    renderWithAuth(fetch);
    await waitFor(() => expect(status()).toBe('unauthenticated'));
    expect(auth.notice).toBeNull();
  });

  it('通信の失敗では確かめられなかった状態にし、再試行できる', async () => {
    let up = false;
    const { fetch } = fakeFetch({
      'GET /auth/me': () => {
        if (!up) throw new TypeError('Failed to fetch');
        return json(200, ME);
      },
    });
    renderWithAuth(fetch, <RequireAuth>中身</RequireAuth>);
    await waitFor(() => expect(status()).toBe('unavailable'));
    expect(screen.getByRole('alert')).toHaveTextContent('ログインの状態を確かめられませんでした');

    up = true;
    await userEvent.click(screen.getByRole('button', { name: '再試行' }));
    await waitFor(() => expect(status()).toBe('authenticated'));
    expect(screen.getByText('中身')).toBeVisible();
  });

  it('5xx でも確かめられなかった状態にする（ログアウトにしない）', async () => {
    const { fetch } = fakeFetch({ 'GET /auth/me': () => json(503, { message: 'service_unavailable' }) });
    renderWithAuth(fetch);
    await waitFor(() => expect(status()).toBe('unavailable'));
  });
});

describe('ログイン中', () => {
  it('signIn でログイン中にし、API にはクッキーを送る（JWT は付けない）', async () => {
    let loggedIn = false;
    const { fetch, requests } = fakeFetch({
      'GET /auth/me': () => (loggedIn ? json(200, ME) : json(401, { message: 'unauthenticated' })),
    });
    renderWithAuth(fetch);
    await waitFor(() => expect(status()).toBe('unauthenticated'));

    loggedIn = true;
    await act(() => auth.signIn());
    expect(status()).toBe('authenticated');
    const result = await auth.api.GET('/auth/me');
    expect(result.data).toEqual(ME);
    const me = requests.at(-1)!;
    expect(me.credentials).toBe('include');
    expect(me.headers.get('Authorization')).toBeNull();
  });

  it('ログインが切れたら、案内を出してログイン画面へ移す', async () => {
    const { fetch } = fakeFetch({ 'GET /auth/me': expiresAfterRestore() });
    renderWithAuth(fetch, <RequireAuth>中身</RequireAuth>);
    await waitFor(() => expect(status()).toBe('authenticated'));

    await act(async () => {
      await auth.api.GET('/auth/me');
    });
    expect(status()).toBe('unauthenticated');
    expect(auth.notice).toBe(SESSION_EXPIRED_MESSAGE);
    expect(router.replace).toHaveBeenCalledWith('/login');
    expect(screen.queryByText('中身')).not.toBeInTheDocument();
  });
});

describe('ログアウト', () => {
  it('確認のあとにログアウトの API を呼び、ログイン画面へ移る', async () => {
    const { fetch, requests } = fakeFetch({
      'GET /auth/me': () => json(200, ME),
      'POST /auth/logout': () => json(200, { message: 'SUCCESS' }),
    });
    renderWithAuth(fetch, <LogoutButton />);
    await waitFor(() => expect(status()).toBe('authenticated'));

    await userEvent.click(screen.getByRole('button', { name: 'ログアウト' }));
    await userEvent.click(screen.getByRole('button', { name: 'ログアウトする' }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(status()).toBe('unauthenticated');
    expect(auth.notice).toBeNull();
    expect(screen.getByText('ログアウトしました')).toBeVisible();
    const logout = requests.find((request) => request.url.endsWith('/auth/logout'))!;
    expect(logout.credentials).toBe('include');
    expect(logout.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
  });

  it('ログアウトの API が失敗しても、ログインしていない状態にする', async () => {
    const { fetch } = fakeFetch({
      'GET /auth/me': () => json(200, ME),
      'POST /auth/logout': () => {
        throw new TypeError('Failed to fetch');
      },
    });
    renderWithAuth(fetch);
    await waitFor(() => expect(status()).toBe('authenticated'));

    await act(() => auth.signOut());
    expect(status()).toBe('unauthenticated');
    expect(auth.notice).toBeNull();
  });
});

describe('ログイン画面', () => {
  it('ログインが切れて戻ったときは案内を出し、出したら消す', async () => {
    const { fetch } = fakeFetch({ 'GET /auth/me': expiresAfterRestore() });
    // ログイン画面への移動の代わりに、ログインしていなければログイン画面を出す
    function Route() {
      return useAuth().status === 'unauthenticated' ? <LoginScreen /> : null;
    }
    renderWithAuth(fetch, <Route />);
    await waitFor(() => expect(status()).toBe('authenticated'));

    await act(async () => {
      await auth.api.GET('/auth/me');
    });
    expect(screen.getByRole('alert')).toHaveTextContent(SESSION_EXPIRED_MESSAGE);
    await waitFor(() => expect(auth.notice).toBeNull());
    expect(screen.getByRole('alert')).toHaveTextContent(SESSION_EXPIRED_MESSAGE);
  });

  it('ログインの状態を確かめられなかったら、再試行してログインを戻せる', async () => {
    let up = false;
    const { fetch } = fakeFetch({ 'GET /auth/me': () => (up ? json(200, ME) : json(503, {})) });
    renderWithAuth(fetch, <LoginScreen />);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('ログインの状態を確かめられませんでした'));

    up = true;
    await userEvent.click(screen.getByRole('button', { name: '再試行' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
  });

  it('ログイン済みならホームへ移る', async () => {
    const { fetch } = fakeFetch({ 'GET /auth/me': () => json(200, ME) });
    renderWithAuth(fetch, <LoginScreen />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
  });
});
