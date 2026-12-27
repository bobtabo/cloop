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
import { ClosetScreen } from '../../../src/features/closet/components/ClosetScreen';
import { BASE, fakeFetch, type Handler, json } from '../../helpers/api';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => '/closet' }));

const ME = { login_provider: 'google', avatar_url: null };

const summary = (id: number, overrides: Record<string, unknown> = {}) => ({
  id,
  name: `アイテム ${id}`,
  category: 'tops',
  color: null,
  brand: null,
  is_favorite: false,
  image_url: null,
  ...overrides,
});

function renderCloset(list: Handler) {
  const { fetch, requests } = fakeFetch({ 'GET /auth/me': () => json(200, ME), 'GET /items': list });
  render(
    <AuthProvider baseUrl={BASE} fetch={fetch}>
      <ToastProvider>
        <ClosetScreen />
      </ToastProvider>
    </AuthProvider>,
  );
  const listRequests = () => requests.filter((request) => new URL(request.url).pathname.endsWith('/items'));
  return { listRequests };
}

const itemNames = () =>
  within(screen.getByRole('list', { name: 'アイテム' }))
    .getAllByRole('link')
    .map((link) => link.textContent);

beforeEach(() => {
  vi.useRealTimers();
});

describe('一覧', () => {
  it('アイテムを出し、詳細へのリンクにする', async () => {
    renderCloset(() =>
      json(200, { items: [summary(1, { brand: 'cloop', is_favorite: true }), summary(2)], next_cursor: null }),
    );
    const link = await screen.findByRole('link', { name: /アイテム 1/ });
    expect(link).toHaveAttribute('href', '/closet/item?id=1');
    expect(link).toHaveTextContent('トップス ・ cloop');
    expect(within(link).getByRole('img', { name: 'お気に入り' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'もっと見る' })).not.toBeInTheDocument();
  });

  it('続きがあれば、カーソルを付けて読み込み、後ろに足す', async () => {
    const { listRequests } = renderCloset((request) =>
      new URL(request.url).searchParams.get('cursor') === 'next'
        ? json(200, { items: [summary(3)], next_cursor: null })
        : json(200, { items: [summary(1), summary(2)], next_cursor: 'next' }),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'もっと見る' }));
    await waitFor(() => expect(itemNames()).toHaveLength(3));
    expect(itemNames().map((name) => name?.split('トップス')[0])).toEqual(['アイテム 1', 'アイテム 2', 'アイテム 3']);
    expect(listRequests()).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'もっと見る' })).not.toBeInTheDocument();
  });

  it('絞り込み（キーワード・カテゴリー・お気に入り）を、まとめて送る', async () => {
    const { listRequests } = renderCloset(() => json(200, { items: [summary(1)], next_cursor: null }));
    await screen.findByRole('link', { name: /アイテム 1/ });
    await userEvent.type(screen.getByRole('searchbox', { name: 'キーワードで探す' }), 'ニット');
    await userEvent.click(screen.getByRole('button', { name: 'アウター' }));
    await userEvent.click(screen.getByRole('button', { name: 'シューズ' }));
    await userEvent.click(screen.getByRole('button', { name: 'お気に入り' }));
    await waitFor(() => {
      const params = new URL(listRequests().at(-1)!.url).searchParams;
      expect(params.get('keyword')).toBe('ニット');
      expect(params.getAll('categories')).toEqual(['outer', 'shoes']);
      expect(params.get('is_favorite')).toBe('true');
    });
    expect(screen.getByRole('button', { name: 'すべて' })).toHaveAttribute('aria-pressed', 'false');
    // 打っているあいだは読み込まず、止まってから読み込む
    expect(listRequests().length).toBeLessThan(6);
  });

  it('絞り込みを変えたら、読み込むまでのあいだも前の条件の続きは読み込まない', async () => {
    renderCloset(() => json(200, { items: [summary(1)], next_cursor: 'next' }));
    await screen.findByRole('button', { name: 'もっと見る' });
    await userEvent.click(screen.getByRole('button', { name: 'お気に入り' }));
    expect(screen.queryByRole('button', { name: 'もっと見る' })).not.toBeInTheDocument();
  });

  it('続きの読み込み中に絞り込みを変えても、新しい条件で続きを読み込める', async () => {
    renderCloset((request) => {
      const params = new URL(request.url).searchParams;
      // 前の条件の続きは返さない（止まったまま）
      if (params.get('cursor') === 'old') return new Promise<Response>(() => undefined);
      if (params.get('cursor') === 'new') return json(200, { items: [summary(3)], next_cursor: null });
      return params.has('is_favorite')
        ? json(200, { items: [summary(2)], next_cursor: 'new' })
        : json(200, { items: [summary(1)], next_cursor: 'old' });
    });
    await userEvent.click(await screen.findByRole('button', { name: 'もっと見る' }));
    await userEvent.click(screen.getByRole('button', { name: 'お気に入り' }));
    await screen.findByRole('link', { name: /アイテム 2/ });
    await userEvent.click(screen.getByRole('button', { name: 'もっと見る' }));
    expect(await screen.findByRole('link', { name: /アイテム 3/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /アイテム 1/ })).not.toBeInTheDocument();
  });

  it('画像を読み込めなければ、画像なしの表示にする', async () => {
    renderCloset(() =>
      json(200, { items: [summary(1, { image_url: 'https://images.test/1.jpg' })], next_cursor: null }),
    );
    const link = await screen.findByRole('link', { name: /アイテム 1/ });
    fireEvent.error(link.querySelector('img')!);
    expect(link.querySelector('img')).toBeNull();
  });

  it('アイテムがなければ、登録を案内する', async () => {
    renderCloset(() => json(200, { items: [], next_cursor: null }));
    expect(await screen.findByText('アイテムを登録しましょう')).toBeInTheDocument();
  });

  it('絞り込んで 0 件なら、条件に合うものがないと出す', async () => {
    renderCloset((request) =>
      new URL(request.url).searchParams.has('is_favorite')
        ? json(200, { items: [], next_cursor: null })
        : json(200, { items: [summary(1)], next_cursor: null }),
    );
    await screen.findByRole('link', { name: /アイテム 1/ });
    await userEvent.click(screen.getByRole('button', { name: 'お気に入り' }));
    expect(await screen.findByText('条件に合うアイテムがありません')).toBeInTheDocument();
  });

  it('読み込めなかったら、再試行できる', async () => {
    let available = false;
    renderCloset(() =>
      available
        ? json(200, { items: [summary(1)], next_cursor: null })
        : json(500, { message: 'internal_server_error' }),
    );
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    available = true;
    await userEvent.click(screen.getByRole('button', { name: '再試行' }));
    expect(await screen.findByRole('link', { name: /アイテム 1/ })).toBeInTheDocument();
  });
});
