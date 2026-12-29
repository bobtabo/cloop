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
    fetchMock.mockImplementation((request) =>
      Promise.resolve(request.url.endsWith('/admin/auth/me') ? json(200, me) : json(200, { message: 'SUCCESS' })),
    );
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
  });

  it('親のメニューは 1 つだけ開く', async () => {
    const user = userEvent.setup();
    await renderLayout();
    const users = within(menu()).getByRole('button', { name: 'ユーザー管理' });
    const masters = within(menu()).getByRole('button', { name: 'マスター管理' });
    expect(users).toHaveAttribute('aria-expanded', 'false');

    await user.click(users);
    expect(users).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu()).getByRole('link', { name: 'ユーザー一覧' })).toHaveAttribute('href', '/users');

    await user.click(masters);
    expect(masters).toHaveAttribute('aria-expanded', 'true');
    expect(users).toHaveAttribute('aria-expanded', 'false');

    await user.click(masters);
    expect(masters).toHaveAttribute('aria-expanded', 'false');
  });

  it('子のメニューの画面では、その親のメニューを開き、選んでいるメニューを目立たせる', async () => {
    navigation.pathname = '/brands';
    await renderLayout();
    expect(within(menu()).getByRole('button', { name: 'マスター管理' })).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu()).getByRole('link', { name: 'ブランド一覧' })).toHaveAttribute('aria-current', 'page');
    expect(within(menu()).getByRole('link', { name: 'ホーム' })).not.toHaveAttribute('aria-current');
  });

  it('サイドバーを折りたたむと名前を隠し、親のメニューを押すと広げて開く', async () => {
    const user = userEvent.setup();
    await renderLayout();
    await user.click(screen.getByRole('button', { name: 'サイドバーを閉じる' }));
    expect(screen.getByRole('button', { name: 'サイドバーを開く' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(menu()).queryByText('ホーム')).not.toBeInTheDocument();

    await user.click(within(menu()).getByRole('button', { name: 'システム管理' }));
    expect(screen.getByRole('button', { name: 'サイドバーを閉じる' })).toBeInTheDocument();
    expect(within(menu()).getByRole('button', { name: 'システム管理' })).toHaveAttribute('aria-expanded', 'true');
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
    expect(within(menu()).queryByRole('button', { name: 'ユーザー管理' })).not.toBeInTheDocument();
    navigation.pathname = '/users';
    render(
      <ConsoleLayout>
        <p>業務の中身</p>
      </ConsoleLayout>,
    );
    expect(await screen.findByText('この画面を使う権限がありません。')).toBeInTheDocument();
    expect(screen.queryByText('業務の中身')).not.toBeInTheDocument();
  });

  it('Administrator にだけ、アカウント管理（利用申請）のメニューを出す', async () => {
    const user = userEvent.setup();
    await renderLayout();
    expect(within(menu()).queryByRole('button', { name: 'アカウント管理' })).not.toBeInTheDocument();
    cleanup();
    me = { ...OPERATOR, role: 'administrator' };
    await renderLayout();
    await user.click(within(menu()).getByRole('button', { name: 'アカウント管理' }));
    expect(within(menu()).getByRole('link', { name: '利用申請' })).toHaveAttribute('href', '/approvals');
  });
});
