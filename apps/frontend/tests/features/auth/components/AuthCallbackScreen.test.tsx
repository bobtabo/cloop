/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthCallbackScreen } from '@/features/auth';

const navigation = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: navigation.replace }) }));

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const fetchMock = vi.fn<(request: Request) => Promise<Response>>();

const pending = {
  state: 'state-1',
  codeVerifier: 'verifier-1',
  nonce: 'nonce-1',
  redirectUri: 'http://localhost:3000/auth/callback',
};

const returnFromGoogle = (search: string) => {
  sessionStorage.setItem('cloop-admin.pending-authorization', JSON.stringify(pending));
  window.history.replaceState({}, '', `/auth/callback?${search}`);
};

describe('Google の認可画面から戻ってきた画面', () => {
  beforeEach(() => {
    navigation.replace.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('管理者としてログインし、ホームへ移る', async () => {
    fetchMock.mockResolvedValue(json(200, { name: '管理 太郎', avatar_url: null }));
    returnFromGoogle('code=auth-code&state=state-1');
    render(<AuthCallbackScreen />);
    expect(screen.getByRole('status')).toHaveTextContent('ログインしています');
    await vi.waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/home'));
    const request = fetchMock.mock.calls[0]![0];
    expect(request.url).toMatch(/\/admin\/auth\/login$/);
    expect(await request.json()).toEqual({
      code: 'auth-code',
      code_verifier: 'verifier-1',
      redirect_uri: pending.redirectUri,
      nonce: 'nonce-1',
    });
  });

  it('管理者として登録されていなければ、文言とログインの画面へ戻るリンクを出す', async () => {
    fetchMock.mockResolvedValue(json(401, { message: 'not_admin' }));
    returnFromGoogle('code=auth-code&state=state-1');
    render(<AuthCallbackScreen />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '管理者として登録されていないため、ログインできません。',
    );
    expect(screen.getByRole('link', { name: 'ログインの画面へ戻る' })).toHaveAttribute('href', '/');
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it('state が合わなければ API を呼ばずに失敗、キャンセルはログインの画面へ戻る', async () => {
    returnFromGoogle('code=auth-code&state=other');
    const { unmount } = render(<AuthCallbackScreen />);
    expect(await screen.findByRole('alert')).toHaveTextContent('ログインできませんでした。');
    unmount();
    returnFromGoogle('error=access_denied&state=state-1');
    render(<AuthCallbackScreen />);
    await vi.waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/'));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
