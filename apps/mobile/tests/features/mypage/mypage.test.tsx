/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMemoryTokenStore, errorMessages } from '@cloop/api';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { MockStoreProvider } from '@/mocks/MockStore';
import { ToastProvider } from '@/shared/components';

import { AuthSessionProvider } from '../../../src/features/auth/hooks/AuthSessionProvider';
import { MyPageScreen } from '../../../src/features/mypage/components/MyPageScreen';
import { codeChallengeOf } from '../../../src/features/auth/lib/pkce';
import { WITHDRAWN_MESSAGE } from '../../../src/features/mypage/hooks/useMyPage';
import { BASE, fakeFetch, json, returnWithCode, type Handler } from '../../helpers/api';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));
jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: () => true }));

const openAuthSession = WebBrowser.openAuthSessionAsync as jest.Mock;
const params = useLocalSearchParams as jest.Mock;

const ME = { login_provider: 'google', avatar_url: null };
const SETTINGS = { region: 'tokyo', temperature_tendency: 'normal', lifestyle: null, version: 2 };
const link = (provider: string, linked: boolean, current = false) => ({
  provider,
  linked,
  is_current: current,
  linked_at: linked ? '2026-12-01T00:00:00Z' : null,
});
const PROVIDERS = { data: [link('google', true, true), link('line', false), link('amazon', false)] };

async function renderMyPage(routes: Record<string, Handler> = {}) {
  const api = fakeFetch({
    'GET /auth/me': () => json(200, ME),
    'GET /settings': () => json(200, SETTINGS),
    'GET /providers': () => json(200, PROVIDERS),
    ...routes,
  });
  const tokenStore = createMemoryTokenStore({ userId: 1, accessToken: 'jwt-1' });
  await render(
    <AuthSessionProvider baseUrl={BASE} fetch={api.fetch} tokenStore={tokenStore}>
      <MockStoreProvider>
        <ToastProvider>
          <MyPageScreen />
        </ToastProvider>
      </MockStoreProvider>
    </AuthSessionProvider>,
  );
  await screen.findByText('Googleでログイン中');
  return { ...api, tokenStore };
}

beforeEach(() => {
  params.mockReturnValue({});
});

/**
 * 認可画面に渡した code_challenge が、API に送った code_verifier から作ったものかを確かめます。
 *
 * @param request - API に送ったリクエスト
 * @returns 送った本文
 */
async function expectPkcePair(request: Request): Promise<Record<string, string>> {
  const [url] = openAuthSession.mock.calls[0] as [string];
  const body = (await request.json()) as Record<string, string>;
  await expect(codeChallengeOf(body.code_verifier!)).resolves.toBe(new URL(url).searchParams.get('code_challenge'));
  return body;
}

describe('マイページ', () => {
  it('ログイン中のプロバイダー・利用設定・ログイン方法を出す', async () => {
    await renderMyPage();
    expect(screen.getByText('東京都')).toBeOnTheScreen();
    expect(screen.getByText('未設定')).toBeOnTheScreen();
    expect(screen.getByText('ログイン中')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Googleの連携を解除' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'LINEを追加' })).toBeEnabled();
    // この環境で使えないプロバイダーは追加できない
    expect(screen.getByRole('button', { name: 'Amazonを追加' })).toBeDisabled();
  });

  it('体感の傾向を変えると、バージョンを付けて保存する', async () => {
    const { sent } = await renderMyPage({ 'PUT /settings/update': () => json(200, { message: 'SUCCESS' }) });
    await fireEvent.press(screen.getByRole('radio', { name: '暑がり' }));
    expect(await screen.findByText('利用設定を保存しました')).toBeOnTheScreen();
    // 保存し終わったら、また選べる
    await waitFor(() => expect(screen.getByRole('radio', { name: '寒がり' })).toBeEnabled());
    expect(await sent('PUT', '/settings/update')[0]!.json()).toEqual({
      region: 'tokyo',
      temperature_tendency: 'heat_sensitive',
      lifestyle: null,
      version: 2,
    });
  });

  it('活動地域が未設定なら、ほかの設定を保存する前に活動地域を選んでもらう', async () => {
    const { sent } = await renderMyPage({ 'GET /settings': () => json(200, { ...SETTINGS, region: null }) });
    await fireEvent.press(screen.getByRole('radio', { name: '暑がり' }));
    expect(await screen.findByText('先に活動地域を設定してください')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: '活動地域' })).toBeOnTheScreen();
    expect(sent('PUT', '/settings/update')).toHaveLength(0);
  });

  it('ほかの端末で変わっていたら（409）、最新の内容を読み込み直す', async () => {
    const { sent } = await renderMyPage({
      'PUT /settings/update': () => json(409, { message: 'version_conflict' }),
    });
    await fireEvent.press(screen.getByRole('radio', { name: '暑がり' }));
    expect(await screen.findByText(errorMessages.version_conflict)).toBeOnTheScreen();
    await waitFor(() => expect(sent('GET', '/settings')).toHaveLength(2));
  });

  it('はじめてのログインでは活動地域を案内し、選んだらホームへ進む', async () => {
    params.mockReturnValue({ setup: '1' });
    const { sent } = await renderMyPage({
      'GET /settings': () => json(200, { ...SETTINGS, region: null }),
      'PUT /settings/update': () => json(200, { message: 'SUCCESS' }),
    });
    expect(screen.getByText('ようこそ。服装の提案に使う活動地域を設定してください。')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /活動地域/ }));
    await fireEvent.press(screen.getByRole('radio', { name: '大阪府' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
    expect(((await sent('PUT', '/settings/update')[0]!.json()) as { region: string }).region).toBe('osaka');
  });

  it('プロバイダーを追加する（認可画面を開き、戻った認可コードで連携する）', async () => {
    openAuthSession.mockImplementation(returnWithCode('code-line'));
    const { sent } = await renderMyPage({ 'POST /providers/store': () => json(200, { message: 'SUCCESS' }) });
    await fireEvent.press(screen.getByRole('button', { name: 'LINEを追加' }));
    expect(await screen.findByText('LINEを連携しました')).toBeOnTheScreen();
    expect(await expectPkcePair(sent('POST', '/providers/store')[0]!)).toMatchObject({
      provider: 'line',
      platform: 'ios',
      code: 'code-line',
      redirect_uri: 'cloop://auth/callback',
    });
  });

  it('最後のログイン方法は解除できない旨を、確認のダイアログに出す', async () => {
    await renderMyPage({ 'DELETE /providers/google/delete': () => json(409, { message: 'last_provider' }) });
    await fireEvent.press(screen.getByRole('button', { name: 'Googleの連携を解除' }));
    await fireEvent.press(screen.getByRole('button', { name: '解除する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(errorMessages.last_provider);
  });

  it('ログアウトすると、端末のユーザー ID と JWT を消してログイン画面へ戻る', async () => {
    const { sent, tokenStore } = await renderMyPage({ 'POST /auth/logout': () => json(200, { message: 'SUCCESS' }) });
    await fireEvent.press(screen.getByRole('button', { name: 'ログアウト' }));
    const dialog = screen.getByRole('header', { name: 'ログアウト' }).parent!.parent!;
    await fireEvent.press(within(dialog).getByRole('button', { name: 'ログアウト' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(sent('POST', '/auth/logout')).toHaveLength(1);
    expect(await tokenStore.get()).toBeNull();
  });

  it('退会は、確認のあとにもう一度ログインして本人であることを確かめてから行う', async () => {
    openAuthSession.mockImplementation(returnWithCode('code-again'));
    const { sent, tokenStore } = await renderMyPage({
      'DELETE /auth/me/delete': () => json(200, { message: 'SUCCESS' }),
    });
    await fireEvent.press(screen.getByRole('button', { name: '退会（アカウントの削除）' }));
    await fireEvent.press(screen.getByRole('button', { name: '次へ' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Googleで確かめて退会する' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(await expectPkcePair(sent('DELETE', '/auth/me/delete')[0]!)).toMatchObject({
      provider: 'google',
      code: 'code-again',
    });
    expect(await screen.findByText(WITHDRAWN_MESSAGE)).toBeOnTheScreen();
    expect(await tokenStore.get()).toBeNull();
  });
});
