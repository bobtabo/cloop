/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMemoryTokenStore, errorMessages } from '@cloop/api';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { ToastProvider } from '@/shared/components';

import { LoginScreen } from '../../../src/features/auth/components/LoginScreen';
import { AuthSessionProvider } from '../../../src/features/auth/hooks/AuthSessionProvider';
import { SETUP_ROUTE } from '../../../src/features/auth/hooks/useLogin';
import { codeChallengeOf } from '../../../src/features/auth/lib/pkce';
import { BASE, fakeFetch, json, returnWithCode, type Handler } from '../../helpers/api';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: () => true }));

const openAuthSession = WebBrowser.openAuthSessionAsync as jest.Mock;

async function renderLogin(routes: Record<string, Handler>) {
  const api = fakeFetch({ 'GET /auth/me': () => json(401, { message: 'unauthenticated' }), ...routes });
  const tokenStore = createMemoryTokenStore();
  await render(
    <AuthSessionProvider baseUrl={BASE} fetch={api.fetch} tokenStore={tokenStore}>
      <ToastProvider>
        <LoginScreen />
      </ToastProvider>
    </AuthSessionProvider>,
  );
  return { ...api, tokenStore };
}

describe('ソーシャルログイン', () => {
  it('OS のブラウザーで認可画面を開き、戻った認可コードでログインして、ユーザー ID と JWT を保存する', async () => {
    openAuthSession.mockImplementation(returnWithCode());
    const { sent, tokenStore } = await renderLogin({
      'POST /auth/login': () => json(200, { access_token: 'jwt-9', user_id: 9, is_new_user: false }),
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Googleでログイン' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));

    const [url, redirectUri] = openAuthSession.mock.calls[0] as [string, string];
    const query = new URL(url).searchParams;
    expect(url.startsWith('https://accounts.google.com/o/oauth2/v2/auth?')).toBe(true);
    expect(redirectUri).toBe('com.googleusercontent.apps.test-google:/oauthredirect');
    expect(query.get('code_challenge_method')).toBe('S256');

    const body = (await sent('POST', '/auth/login')[0]!.json()) as Record<string, string>;
    expect(body).toEqual({
      provider: 'google',
      platform: 'ios',
      code: 'code-1',
      code_verifier: expect.any(String),
      redirect_uri: redirectUri,
      nonce: query.get('nonce'),
    });
    // 認可画面に渡した code_challenge は、API に送った code_verifier から作ったもの
    await expect(codeChallengeOf(body.code_verifier!)).resolves.toBe(query.get('code_challenge'));
    expect(await tokenStore.get()).toEqual({ userId: 9, accessToken: 'jwt-9' });
  });

  it('はじめてのログインなら、利用設定へ案内する', async () => {
    openAuthSession.mockImplementation(returnWithCode());
    await renderLogin({
      'POST /auth/login': () => json(200, { access_token: 'jwt-1', user_id: 1, is_new_user: true }),
    });
    await fireEvent.press(screen.getByRole('button', { name: 'LINEでログイン' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(SETUP_ROUTE));
  });

  it('認可画面を閉じたら、何も送らずにログイン画面のままにする', async () => {
    openAuthSession.mockResolvedValue({ type: 'cancel' });
    const { sent } = await renderLogin({});
    await fireEvent.press(screen.getByRole('button', { name: 'Googleでログイン' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Googleでログイン' })).toBeEnabled());
    expect(sent('POST', '/auth/login')).toHaveLength(0);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('戻った state が違えば、送らずにエラーを出す', async () => {
    openAuthSession.mockImplementation(async (_url: string, redirectUri: string) => ({
      type: 'success',
      url: `${redirectUri}?code=c&state=forged`,
    }));
    const { sent } = await renderLogin({});
    await fireEvent.press(screen.getByRole('button', { name: 'Googleでログイン' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(errorMessages.invalid_authorization);
    expect(sent('POST', '/auth/login')).toHaveLength(0);
  });

  it('ログインの API が失敗したら、その理由を出す', async () => {
    openAuthSession.mockImplementation(returnWithCode());
    await renderLogin({ 'POST /auth/login': () => json(400, { message: 'invalid_authorization' }) });
    await fireEvent.press(screen.getByRole('button', { name: 'Googleでログイン' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(errorMessages.invalid_authorization);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('クライアント ID が設定されていないプロバイダーは押せない', async () => {
    await renderLogin({});
    expect(screen.getByRole('button', { name: 'Amazonでログイン' })).toBeDisabled();
  });

  it('利用規約を、アプリ内のブラウザで開く', async () => {
    await renderLogin({});
    await fireEvent.press(screen.getByRole('link', { name: '利用規約' }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('http://localhost:3000/terms');
  });
});
