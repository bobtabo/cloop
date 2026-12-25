import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/shared/components';

import { LoginScreen } from './components/LoginScreen';
import { LogoutButton } from './components/LogoutButton';
import { RequireAuth } from './components/RequireAuth';
import { AuthProvider, SESSION_EXPIRED_MESSAGE, useAuth, type AuthContextValue } from './hooks/AuthProvider';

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

describe('ページを開いたときのログインの状態', () => {
  it('クッキーで JWT を取り直せたらログイン中にする', async () => {
    const { fetch, requests } = fakeFetch({ 'POST /auth/refresh': () => json(200, { access_token: 'jwt-1' }) });
    renderWithAuth(fetch);
    expect(status()).toBe('restoring');
    await waitFor(() => expect(status()).toBe('authenticated'));

    const refresh = requests[0]!;
    expect(refresh.credentials).toBe('include');
    expect(refresh.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
  });

  it('取り直しを拒否されたら、案内を出さずにログインしていない状態にする', async () => {
    const { fetch } = fakeFetch({ 'POST /auth/refresh': () => json(401, { message: 'unauthenticated' }) });
    renderWithAuth(fetch);
    await waitFor(() => expect(status()).toBe('unauthenticated'));
    expect(auth.notice).toBeNull();
  });

  it('通信の失敗では確かめられなかった状態にし、再試行できる', async () => {
    let up = false;
    const { fetch } = fakeFetch({
      'POST /auth/refresh': () => {
        if (!up) throw new TypeError('Failed to fetch');
        return json(200, { access_token: 'jwt-1' });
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
    const { fetch } = fakeFetch({ 'POST /auth/refresh': () => json(503, { message: 'service_unavailable' }) });
    renderWithAuth(fetch);
    await waitFor(() => expect(status()).toBe('unavailable'));
  });
});

describe('ログイン中', () => {
  it('signIn で JWT を持ち、API に付けて送る', async () => {
    const { fetch, requests } = fakeFetch({
      'POST /auth/refresh': () => json(401, { message: 'unauthenticated' }),
      'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }),
    });
    renderWithAuth(fetch);
    await waitFor(() => expect(status()).toBe('unauthenticated'));

    await act(() => auth.signIn('jwt-login'));
    expect(status()).toBe('authenticated');
    const result = await auth.api.GET('/auth/me');
    expect(result.data).toEqual({ login_provider: 'google', avatar_url: null });
    const me = requests.find((request) => request.url.endsWith('/auth/me'))!;
    expect(me.headers.get('Authorization')).toBe('Bearer jwt-login');
    // ログイン・リフレッシュ・ログアウトのほかはクッキーを送らない
    expect(me.credentials).not.toBe('include');
  });

  it('ログインが切れて取り直しも拒否されたら、案内を出してログイン画面へ移す', async () => {
    let refreshes = 0;
    const { fetch } = fakeFetch({
      'POST /auth/refresh': () => (++refreshes === 1 ? json(200, { access_token: 'jwt-1' }) : json(401, {})),
      'GET /auth/me': () => json(401, { message: 'unauthenticated' }),
    });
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
      'POST /auth/refresh': () => json(200, { access_token: 'jwt-1' }),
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
    expect(logout.headers.get('Authorization')).toBe('Bearer jwt-1');
  });

  it('ログアウトの API が失敗しても、端末の JWT は捨てる', async () => {
    const { fetch, requests } = fakeFetch({
      'POST /auth/refresh': () => json(200, { access_token: 'jwt-1' }),
      'POST /auth/logout': () => {
        throw new TypeError('Failed to fetch');
      },
      'GET /auth/me': () => json(200, {}),
    });
    renderWithAuth(fetch);
    await waitFor(() => expect(status()).toBe('authenticated'));

    await act(() => auth.signOut());
    expect(status()).toBe('unauthenticated');
    expect(auth.notice).toBeNull();
    await auth.api.GET('/auth/me');
    expect(requests.at(-1)!.headers.get('Authorization')).toBeNull();
  });
});

describe('ログイン画面', () => {
  it('ログインが切れて戻ったときは案内を出し、出したら消す', async () => {
    let refreshes = 0;
    const { fetch } = fakeFetch({
      'POST /auth/refresh': () => (++refreshes === 1 ? json(200, { access_token: 'jwt-1' }) : json(401, {})),
      'GET /auth/me': () => json(401, {}),
    });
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
    const { fetch } = fakeFetch({
      'POST /auth/refresh': () => (up ? json(200, { access_token: 'jwt-1' }) : json(503, {})),
    });
    renderWithAuth(fetch, <LoginScreen />);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('ログインの状態を確かめられませんでした'));

    up = true;
    await userEvent.click(screen.getByRole('button', { name: '再試行' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
  });

  it('ログイン済みならホームへ移る', async () => {
    const { fetch } = fakeFetch({ 'POST /auth/refresh': () => json(200, { access_token: 'jwt-1' }) });
    renderWithAuth(fetch, <LoginScreen />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
  });
});
