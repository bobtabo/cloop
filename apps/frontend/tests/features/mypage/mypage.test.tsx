/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/shared/components';

import { AuthProvider } from '../../../src/features/auth/hooks/AuthProvider';
import { MyPageScreen } from '../../../src/features/mypage/components/MyPageScreen';
import { BASE, fakeFetch, type Handler, json } from '../../helpers/api';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/mypage',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
const navigation = vi.hoisted(() => ({ navigateTo: vi.fn() }));
vi.mock('../../../src/features/auth/lib/navigation', () => navigation);

const ME = { login_provider: 'google', avatar_url: 'https://avatar.test/me.png' };
const SETTINGS = { region: 'tokyo', temperature_tendency: 'normal', lifestyle: null, version: 3 };
const PROVIDERS = {
  data: [
    { provider: 'google', linked: true, is_current: true, linked_at: '2026-12-01T00:00:00Z' },
    { provider: 'line', linked: false, is_current: false, linked_at: null },
    { provider: 'amazon', linked: false, is_current: false, linked_at: null },
  ],
};

function renderMyPage(routes: Record<string, Handler> = {}) {
  const { fetch, requests } = fakeFetch({
    'GET /auth/me': () => json(200, ME),
    'GET /settings': () => json(200, SETTINGS),
    'GET /providers': () => json(200, PROVIDERS),
    ...routes,
  });
  render(
    <AuthProvider baseUrl={BASE} fetch={fetch}>
      <ToastProvider>
        <MyPageScreen />
      </ToastProvider>
    </AuthProvider>,
  );
  return { requests };
}

beforeEach(() => {
  router.replace.mockReset();
  navigation.navigateTo.mockReset();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/mypage');
});

describe('上部', () => {
  it('ログイン中のプロバイダーとアバターを出す', async () => {
    renderMyPage();
    expect(await screen.findByRole('img', { name: 'アバター' })).toHaveAttribute('src', ME.avatar_url);
    expect(screen.getByText('Googleでログイン中')).toBeInTheDocument();
  });

  it('アバターがなければ、既定のアイコンを出す', async () => {
    renderMyPage({ 'GET /auth/me': () => json(200, { login_provider: 'amazon', avatar_url: null }) });
    const avatar = await screen.findByRole('img', { name: 'アバター' });
    expect(avatar.tagName).toBe('SPAN');
    expect(screen.getByText('Amazonでログイン中')).toBeInTheDocument();
  });

  it('アバターを読み込めなければ、既定のアイコンにする', async () => {
    renderMyPage();
    const image = await screen.findByRole('img', { name: 'アバター' });
    fireEvent.error(image);
    expect(screen.getByRole('img', { name: 'アバター' }).tagName).toBe('SPAN');
  });

  it('読み込めなかったら、再試行できる', async () => {
    let available = false;
    renderMyPage({
      'GET /settings': () => (available ? json(200, SETTINGS) : json(503, { message: 'service_unavailable' })),
    });
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    available = true;
    await userEvent.click(screen.getByRole('button', { name: '再試行' }));
    expect(await screen.findByLabelText('活動地域')).toHaveValue('tokyo');
  });
});

describe('利用設定', () => {
  it('変えた値とバージョンを付けて保存する', async () => {
    const { requests } = renderMyPage({ 'PUT /settings/update': () => json(200, { message: 'SUCCESS' }) });
    const save = await screen.findByRole('button', { name: '保存する' });
    expect(save).toBeDisabled();
    await userEvent.selectOptions(screen.getByLabelText('活動地域'), 'osaka');
    await userEvent.click(screen.getByRole('radio', { name: '寒がり' }));
    await userEvent.selectOptions(screen.getByLabelText('ライフスタイル'), 'desk_work');
    await userEvent.click(save);
    await screen.findByText('利用設定を保存しました');
    const update = requests.find((request) => request.method === 'PUT')!;
    expect(await update.json()).toEqual({
      region: 'osaka',
      temperature_tendency: 'cold_sensitive',
      lifestyle: 'desk_work',
      version: 3,
    });
  });

  it('ほかの操作で変わっていたら、理由を出す', async () => {
    renderMyPage({ 'PUT /settings/update': () => json(409, { message: 'version_conflict' }) });
    await userEvent.selectOptions(await screen.findByLabelText('活動地域'), 'osaka');
    await userEvent.click(screen.getByRole('button', { name: '保存する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('ほかの操作で内容が変わっています');
  });

  it('ほかの操作で変わっていたら、最新の内容を読み込み直して、そのバージョンで保存し直せる', async () => {
    let version = 3;
    const { requests } = renderMyPage({
      'GET /settings': () => json(200, { ...SETTINGS, version }),
      'PUT /settings/update': async (request) => {
        const body = (await request.json()) as { version: number };
        return body.version === version
          ? json(200, { message: 'SUCCESS' })
          : json(409, { message: 'version_conflict' });
      },
    });
    await userEvent.selectOptions(await screen.findByLabelText('活動地域'), 'osaka');
    version = 4;
    await userEvent.click(screen.getByRole('button', { name: '保存する' }));
    await userEvent.click(await screen.findByRole('button', { name: '最新の内容を読み込む' }));
    // 入力欄は最新の内容に戻る
    await waitFor(() => expect(screen.getByLabelText('活動地域')).toHaveValue('tokyo'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('活動地域'), 'osaka');
    await userEvent.click(screen.getByRole('button', { name: '保存する' }));
    await screen.findByText('利用設定を保存しました');
    const updates = requests.filter((request) => request.method === 'PUT');
    expect(updates).toHaveLength(2);
  });

  it('保存しているあいだは、入力欄を変えられない', async () => {
    let finish: (response: Response) => void = () => undefined;
    renderMyPage({ 'PUT /settings/update': () => new Promise<Response>((resolve) => (finish = resolve)) });
    await userEvent.selectOptions(await screen.findByLabelText('活動地域'), 'osaka');
    await userEvent.click(screen.getByRole('button', { name: '保存する' }));
    await waitFor(() => expect(screen.getByLabelText('活動地域')).toBeDisabled());
    expect(screen.getByRole('radio', { name: '寒がり' })).toBeDisabled();
    finish(json(200, { message: 'SUCCESS' }));
    await screen.findByText('利用設定を保存しました');
  });

  it('最初のログインのあとは活動地域を案内し、保存したらホームへ進む', async () => {
    window.history.replaceState(null, '', '/mypage?setup=1');
    renderMyPage({
      'GET /settings': () => json(200, { ...SETTINGS, region: null }),
      'PUT /settings/update': () => json(200, { message: 'SUCCESS' }),
    });
    expect(await screen.findByRole('region', { name: 'はじめての設定' })).toBeInTheDocument();
    // 活動地域を選ぶまでは保存できない
    await userEvent.click(screen.getByRole('radio', { name: '暑がり' }));
    expect(screen.getByRole('button', { name: '保存する' })).toBeDisabled();
    await userEvent.selectOptions(screen.getByLabelText('活動地域'), 'tokyo');
    await userEvent.click(screen.getByRole('button', { name: '保存する' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/home'));
  });

  it('最初のログインのあとの案内は、あとで設定することもできる', async () => {
    window.history.replaceState(null, '', '/mypage?setup=1');
    renderMyPage({ 'GET /settings': () => json(200, { ...SETTINGS, region: null }) });
    await userEvent.click(await screen.findByRole('button', { name: 'あとで設定する' }));
    expect(router.replace).toHaveBeenCalledWith('/home');
  });
});

describe('ログイン方法', () => {
  it('追加は、そのプロバイダーの認可画面へ移る', async () => {
    renderMyPage();
    await userEvent.click(await screen.findByRole('button', { name: 'LINEを追加' }));
    await waitFor(() => expect(navigation.navigateTo).toHaveBeenCalledOnce());
    const url = new URL(navigation.navigateTo.mock.calls[0]![0] as string);
    expect(url.origin).toBe('https://access.line.me');
    // クライアント ID が設定されていないプロバイダーは追加できない
    expect(screen.getByRole('button', { name: 'Amazonを追加' })).toBeDisabled();
  });

  it('解除は確認してから行い、最後の 1 つなら理由を出す', async () => {
    const { requests } = renderMyPage({
      'DELETE /providers/google/delete': () => json(409, { message: 'last_provider' }),
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Googleの連携を解除' }));
    const dialog = screen.getByRole('dialog', { name: '連携の解除' });
    // 確認するまでは解除しない
    expect(requests.filter((request) => request.method === 'DELETE')).toHaveLength(0);
    await userEvent.click(within(dialog).getByRole('button', { name: '解除する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('最後のログイン方法は解除できません');
    expect(requests.filter((request) => request.method === 'DELETE')).toHaveLength(1);
  });

  it('解除したら、連携状態を読み込み直す', async () => {
    let linked = true;
    renderMyPage({
      'GET /providers': () =>
        json(200, {
          data: [
            PROVIDERS.data[0],
            { provider: 'line', linked, is_current: false, linked_at: linked ? '2026-12-02T00:00:00Z' : null },
            PROVIDERS.data[2],
          ],
        }),
      'DELETE /providers/line/delete': () => {
        linked = false;
        return json(200, { message: 'SUCCESS' });
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'LINEの連携を解除' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '解除する' }));
    expect(await screen.findByRole('button', { name: 'LINEを追加' })).toBeInTheDocument();
    expect(screen.getByText('LINEの連携を解除しました')).toBeInTheDocument();
  });
});

describe('退会', () => {
  it('確認のあと、連携しているプロバイダーで再認証する', async () => {
    renderMyPage();
    await userEvent.click(await screen.findByRole('button', { name: '退会（アカウントの削除）' }));
    await userEvent.click(within(screen.getByRole('dialog', { name: '退会' })).getByRole('button', { name: '次へ' }));
    const dialog = screen.getByRole('dialog', { name: '本人確認' });
    // 連携していないプロバイダーでは再認証できない
    expect(within(dialog).queryByRole('button', { name: /LINE/ })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Googleで確かめて退会する' }));
    await waitFor(() => expect(navigation.navigateTo).toHaveBeenCalledOnce());
    expect(sessionStorage.getItem('cloop.pending-authorization')).toContain('"purpose":"withdraw"');
  });
});
