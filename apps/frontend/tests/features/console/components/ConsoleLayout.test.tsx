/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConsoleLayout } from '@/features/console';

const navigation = vi.hoisted(() => ({ pathname: '/home' }));

vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname }));

/**
 * 管理サイトの枠を描画する。
 */
const renderLayout = () =>
  render(
    <ConsoleLayout>
      <p>中身</p>
    </ConsoleLayout>,
  );

const menu = () => screen.getByRole('navigation', { name: 'メインメニュー' });

describe('管理サイトの枠', () => {
  beforeEach(() => {
    navigation.pathname = '/home';
  });

  it('中身とホームを出し、いまの画面のホームを目立たせる', () => {
    renderLayout();
    expect(screen.getByText('中身')).toBeInTheDocument();
    expect(within(menu()).getByRole('link', { name: 'ホーム' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'cloop' })).toHaveAttribute('href', '/home');
  });

  it('親のメニューは 1 つだけ開く', async () => {
    const user = userEvent.setup();
    renderLayout();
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

  it('子のメニューの画面では、その親のメニューを開き、選んでいるメニューを目立たせる', () => {
    navigation.pathname = '/brands';
    renderLayout();
    expect(within(menu()).getByRole('button', { name: 'マスター管理' })).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu()).getByRole('link', { name: 'ブランド一覧' })).toHaveAttribute('aria-current', 'page');
    expect(within(menu()).getByRole('link', { name: 'ホーム' })).not.toHaveAttribute('aria-current');
  });

  it('サイドバーを折りたたむと名前を隠し、親のメニューを押すと広げて開く', async () => {
    const user = userEvent.setup();
    renderLayout();
    await user.click(screen.getByRole('button', { name: 'サイドバーを閉じる' }));
    expect(screen.getByRole('button', { name: 'サイドバーを開く' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(menu()).queryByText('ホーム')).not.toBeInTheDocument();

    await user.click(within(menu()).getByRole('button', { name: 'システム管理' }));
    expect(screen.getByRole('button', { name: 'サイドバーを閉じる' })).toBeInTheDocument();
    expect(within(menu()).getByRole('button', { name: 'システム管理' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('アカウントのメニューを開き、ログアウトでログインの画面へ戻る', async () => {
    const user = userEvent.setup();
    renderLayout();
    const trigger = screen.getByRole('button', { name: 'アカウントメニュー' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    const account = screen.getByRole('menu', { name: 'アカウント' });
    expect(within(account).getByText('管理者')).toBeInTheDocument();
    expect(within(account).getByRole('menuitem', { name: 'ログアウト' })).toHaveAttribute('href', '/');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    await user.click(screen.getByText('中身'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
