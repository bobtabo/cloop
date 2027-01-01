/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ConsoleLayout } from '@/features/console';

const navigation = vi.hoisted(() => ({ pathname: '/home', replace: vi.fn() }));

const OPERATOR = { name: '管理 太郎', avatar_url: null, role: 'operator', status: 'active' };
let me: Record<string, unknown> = OPERATOR;

vi.mock('next/navigation', () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ replace: navigation.replace }),
}));

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const fetchMock = vi.fn<(request: Request) => Promise<Response>>();

const renderLayout = async () => {
  render(
    <ConsoleLayout>
      <p>中身</p>
    </ConsoleLayout>,
  );
  await screen.findByText('中身');
};

const menu = () => screen.getByRole('navigation', { name: 'メインメニュー' });

describe('管理サイトの枠', () => {
  beforeEach(() => {
    navigation.pathname = '/home';
    navigation.replace.mockReset();
    me = OPERATOR;
    fetchMock.mockReset();
    fetchMock.mockImplementation((request) => {
      if (request.url.endsWith('/admin/auth/me')) return Promise.resolve(json(200, me));
      if (request.url.includes('/admin/staffs?')) {
        return Promise.resolve(
          json(200, { data: [], pager: { current_page: 1, last_page: 1, per_page: 1, total: 3 } }),
        );
      }
      return Promise.resolve(json(200, { message: 'SUCCESS' }));
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('中身とホームを出し、いまの画面のホームを目立たせる', async () => {
    await renderLayout();
    expect(screen.getByText('中身')).toBeInTheDocument();
    expect(within(menu()).getByRole('link', { name: 'ホーム' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'cloop' })).toHaveAttribute('href', '/home');
    expect(screen.getByRole('banner')).not.toHaveTextContent('利用申請が');
  });

  it('親のメニューは 1 つだけ開き、子が 1 つのメニューは直接その画面へ移る', async () => {
    const user = userEvent.setup();
    me = { ...OPERATOR, role: 'administrator' };
    await renderLayout();
    expect(within(menu()).getByRole('link', { name: 'ユーザー管理' })).toHaveAttribute('href', '/users');
    expect(within(menu()).getByRole('link', { name: 'メンテナンス管理' })).toHaveAttribute('href', '/maintenance');
    const contents = within(menu()).getByRole('button', { name: 'コンテンツ管理' });
    const accounts = within(menu()).getByRole('button', { name: 'アカウント管理' });
    expect(contents).toHaveAttribute('aria-expanded', 'false');

    await user.click(contents);
    expect(contents).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu()).getByRole('link', { name: 'お知らせ' })).toHaveAttribute('href', '/announcements');

    await user.click(accounts);
    expect(accounts).toHaveAttribute('aria-expanded', 'true');
    expect(contents).toHaveAttribute('aria-expanded', 'false');

    await user.click(accounts);
    expect(accounts).toHaveAttribute('aria-expanded', 'false');
  });

  it('子のメニューの画面では、その親のメニューを開き、選んでいるメニューを目立たせる', async () => {
    navigation.pathname = '/policy-privacy';
    await renderLayout();
    expect(within(menu()).getByRole('button', { name: 'コンテンツ管理' })).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu()).getByRole('link', { name: 'プライバシーポリシー' })).toHaveAttribute('aria-current', 'page');
    expect(within(menu()).getByRole('link', { name: 'ホーム' })).not.toHaveAttribute('aria-current');
  });

  it('子が 1 つのメニューの画面では、そのメニューを目立たせる', async () => {
    navigation.pathname = '/users';
    await renderLayout();
    expect(within(menu()).getByRole('link', { name: 'ユーザー管理' })).toHaveAttribute('aria-current', 'page');
  });

  it('サイドバーを折りたたむと名前を隠し、親のメニューを押すと広げて開く', async () => {
    const user = userEvent.setup();
    await renderLayout();
    await user.click(screen.getByRole('button', { name: 'サイドバーを閉じる' }));
    expect(screen.getByRole('button', { name: 'サイドバーを開く' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(menu()).queryByText('ホーム')).not.toBeInTheDocument();

    await user.click(within(menu()).getByRole('button', { name: 'コンテンツ管理' }));
    expect(screen.getByRole('button', { name: 'サイドバーを閉じる' })).toBeInTheDocument();
    expect(within(menu()).getByRole('button', { name: 'コンテンツ管理' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('ログインしていなければ、ログインの画面へ戻る', async () => {
    fetchMock.mockResolvedValue(json(401, { message: 'unauthenticated' }));
    render(
      <ConsoleLayout>
        <p>中身</p>
      </ConsoleLayout>,
    );
    await vi.waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/'));
    expect(screen.queryByText('中身')).not.toBeInTheDocument();
  });

  it('アカウントのメニューに、ログイン中の管理者を出し、ログアウトでログインの画面へ戻る', async () => {
    const user = userEvent.setup();
    await renderLayout();
    const trigger = screen.getByRole('button', { name: 'アカウントメニュー' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    const account = screen.getByRole('menu', { name: 'アカウント' });
    expect(within(account).getByText('管理 太郎')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    await user.click(screen.getByText('中身'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: 'ログアウト' }));
    await vi.waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/'));
    const logout = fetchMock.mock.calls.map(([request]) => request).find((r) => r.url.endsWith('/admin/auth/logout'));
    expect(logout?.method).toBe('POST');
    expect(logout?.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
  });

  it('Guest には業務のメニューを出さず、業務の画面を開いても中身を出さない', async () => {
    me = { ...OPERATOR, role: 'guest', status: 'pending' };
    await renderLayout();
    expect(within(menu()).getByRole('link', { name: 'ホーム' })).toBeInTheDocument();
    expect(within(menu()).queryByRole('link', { name: 'ユーザー管理' })).not.toBeInTheDocument();
    navigation.pathname = '/users';
    render(
      <ConsoleLayout>
        <p>業務の中身</p>
      </ConsoleLayout>,
    );
    expect(await screen.findByText('この画面を使う権限がありません。')).toBeInTheDocument();
    expect(screen.queryByText('業務の中身')).not.toBeInTheDocument();
  });

  it('ヘッダーに、いまの環境のバッジを出す（本番と、設定が無いときは出さない）', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'staging');
    await renderLayout();
    expect(within(screen.getByRole('banner')).getByText('Staging')).toBeInTheDocument();
    expect(within(screen.getByRole('banner')).queryByText('Local')).not.toBeInTheDocument();
    cleanup();
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production');
    await renderLayout();
    expect(within(screen.getByRole('banner')).queryByText('Staging')).not.toBeInTheDocument();
    vi.unstubAllEnvs();
  });

  it('Administrator には、ヘッダーに利用申請の件数を出し、利用申請の画面へ移れるようにする', async () => {
    me = { ...OPERATOR, role: 'administrator' };
    await renderLayout();
    const link = await within(screen.getByRole('banner')).findByRole('link', { name: /利用申請が 2 件あります/ });
    expect(link).toHaveAttribute('href', '/approvals');
  });

  it('Administrator にだけ、アカウント管理・メンテナンス管理のメニューを出す', async () => {
    const user = userEvent.setup();
    await renderLayout();
    expect(within(menu()).queryByRole('button', { name: 'アカウント管理' })).not.toBeInTheDocument();
    expect(within(menu()).queryByRole('link', { name: 'メンテナンス管理' })).not.toBeInTheDocument();
    cleanup();
    me = { ...OPERATOR, role: 'administrator' };
    await renderLayout();
    await user.click(within(menu()).getByRole('button', { name: 'アカウント管理' }));
    expect(within(menu()).getByRole('link', { name: '利用申請' })).toHaveAttribute('href', '/approvals');
  });
});
