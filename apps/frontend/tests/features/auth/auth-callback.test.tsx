/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/shared/components';

import { AuthCallback, SETUP_PATH } from '../../../src/features/auth/components/AuthCallback';
import { AuthProvider } from '../../../src/features/auth/hooks/AuthProvider';
import type { Provider } from '@cloop/shared';

import { type AuthorizationPurpose, beginAuthorization } from '../../../src/features/auth/lib/authorization';
import { BASE, fakeFetch, type Handler, json } from '../../helpers/api';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/auth/callback' }));

const ME = { login_provider: 'google', avatar_url: null };
const unauthenticated: Handler = () => json(401, { message: 'unauthenticated' });

/** 認可画面を開いてから、その state で戻ってきた URL にする。 */
async function returnFromProvider(
  purpose: AuthorizationPurpose,
  returnTo: string,
  query: Record<string, string> = {},
  provider: Provider = 'google',
) {
  const url = new URL(await beginAuthorization(provider, purpose, returnTo));
  const search = new URLSearchParams({ state: url.searchParams.get('state')!, code: 'auth-code', ...query });
  window.history.replaceState(null, '', `/auth/callback?${search.toString()}`);
}

function renderCallback(routes: Record<string, Handler>) {
  const { fetch, requests } = fakeFetch(routes);
  render(
    <AuthProvider baseUrl={BASE} fetch={fetch}>
      <ToastProvider>
        <AuthCallback />
      </ToastProvider>
    </AuthProvider>,
  );
  return { requests };
}

beforeEach(() => {
  router.replace.mockReset();
  sessionStorage.clear();
});

describe('ログイン', () => {
  it('認可コード・PKCE の値・nonce を送り、初回登録なら利用設定へ移る', async () => {
    await returnFromProvider('login', '/login');
    const { requests } = renderCallback({
      'GET /auth/me': unauthenticated,
      'POST /auth/login': () => json(200, { is_new_user: true }),
    });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(SETUP_PATH));
    const login = requests.find((request) => request.url.endsWith('/auth/login'))!;
    const body = (await login.json()) as Record<string, string>;
    expect(body).toMatchObject({ provider: 'google', platform: 'web', code: 'auth-code' });
    expect(body.code_verifier).toBeTruthy();
    expect(body.nonce).toBeTruthy();
  });

  it.each([
    ['line', true],
    ['amazon', false],
  ] as const)('%s でも、そのプロバイダーの認可の結果を送る（nonce は OIDC のときだけ）', async (provider, hasNonce) => {
    await returnFromProvider('login', '/login', {}, provider);
    const { requests } = renderCallback({
      'GET /auth/me': unauthenticated,
      'POST /auth/login': () => json(200, { is_new_user: false }),
    });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
    const login = requests.find((request) => request.url.endsWith('/auth/login'))!;
    const body = (await login.json()) as Record<string, string>;
    expect(body.provider).toBe(provider);
    expect('nonce' in body).toBe(hasNonce);
  });

  it('登録済みならホームへ移る', async () => {
    await returnFromProvider('login', '/login');
    renderCallback({
      'GET /auth/me': unauthenticated,
      'POST /auth/login': () => json(200, { is_new_user: false }),
    });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
  });

  it('検証に失敗したらエラーを出し、ログイン画面へ戻れる', async () => {
    await returnFromProvider('login', '/login');
    renderCallback({
      'GET /auth/me': unauthenticated,
      'POST /auth/login': () => json(401, { message: 'invalid_authorization' }),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('ログインできませんでした');
    screen.getByRole('button', { name: '戻る' }).click();
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  it('state が一致しなければ、API を呼ばずにエラーにする', async () => {
    await returnFromProvider('login', '/login', { state: 'forged' });
    const { requests } = renderCallback({ 'GET /auth/me': unauthenticated });
    expect(await screen.findByRole('alert')).toHaveTextContent('ログインできませんでした');
    expect(requests.some((request) => request.url.endsWith('/auth/login'))).toBe(false);
  });

  it('キャンセルしたら、エラーにせず元の画面へ戻る', async () => {
    await returnFromProvider('login', '/login', { error: 'access_denied' });
    renderCallback({ 'GET /auth/me': unauthenticated });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('プロバイダーの追加', () => {
  it('連携したらマイページへ戻り、完了を出す', async () => {
    await returnFromProvider('link', '/mypage');
    const { requests } = renderCallback({
      'GET /auth/me': () => json(200, ME),
      'POST /providers/store': () => json(200, { provider: 'google', linked: true, is_current: false }),
    });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/mypage'));
    expect(await screen.findByText('Googleを連携しました')).toBeInTheDocument();
    expect(requests.some((request) => request.url.endsWith('/providers/store'))).toBe(true);
  });

  it('別のアカウントで使われていたら、理由を出してマイページへ戻れる', async () => {
    await returnFromProvider('link', '/mypage');
    renderCallback({
      'GET /auth/me': () => json(200, ME),
      'POST /providers/store': () => json(409, { message: 'provider_linked_to_another_user' }),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('すでに別の cloop のアカウントで使われています');
    screen.getByRole('button', { name: '戻る' }).click();
    expect(router.replace).toHaveBeenCalledWith('/mypage');
  });
});

describe('退会', () => {
  it('再認証の結果で退会し、完了を出してからログイン画面へ進める', async () => {
    await returnFromProvider('withdraw', '/mypage');
    const { requests } = renderCallback({
      'GET /auth/me': () => json(200, ME),
      'DELETE /auth/me/delete': () => json(200, { message: 'SUCCESS' }),
      'POST /auth/logout': unauthenticated,
    });
    expect(await screen.findByRole('heading', { name: '退会しました' })).toBeInTheDocument();
    const withdraw = requests.find((request) => request.method === 'DELETE')!;
    expect(await withdraw.json()).toMatchObject({ provider: 'google', code: 'auth-code' });
    screen.getByRole('button', { name: 'ログイン画面へ' }).click();
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  it('再認証に失敗したら、退会せずにエラーを出す', async () => {
    await returnFromProvider('withdraw', '/mypage');
    renderCallback({
      'GET /auth/me': () => json(200, ME),
      'DELETE /auth/me/delete': () => json(400, { message: 'invalid_authorization' }),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('ログインできませんでした');
    expect(screen.queryByRole('heading', { name: '退会しました' })).not.toBeInTheDocument();
  });
});
