/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMemoryTokenStore } from '@cloop/api';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { ToastProvider } from '@/shared/components';

import { AuthSessionProvider } from '../../../src/features/auth/hooks/AuthSessionProvider';
import { ClosetScreen } from '../../../src/features/closet/components/ClosetScreen';
import { BASE, fakeFetch, json, type Handler } from '../../helpers/api';

// 画面に戻ったときの処理を、テストから呼べるようにする
const focusCallbacks: (() => void)[] = [];
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<{ useEffect: (effect: () => void, deps: unknown[]) => void }>('react');
  return {
    router: { push: jest.fn(), setParams: jest.fn() },
    useFocusEffect: (callback: () => void) => {
      useEffect(() => {
        focusCallbacks.push(callback);
        callback();
      }, [callback]);
    },
  };
});
jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: () => true }));

const summary = (id: number, name: string, isFavorite = false) => ({
  id,
  name,
  category: 'tops',
  color: 'blue',
  brand: null,
  is_favorite: isFavorite,
  image_url: `https://images.test/${id}.jpg`,
});

async function renderCloset(handler: Handler, initialCategory?: string) {
  const api = fakeFetch({ 'GET /items': handler });
  await render(
    <AuthSessionProvider
      baseUrl={BASE}
      fetch={api.fetch}
      tokenStore={createMemoryTokenStore({ userId: 1, accessToken: 'jwt-1' })}
    >
      <ToastProvider>
        <ClosetScreen initialCategory={initialCategory} />
      </ToastProvider>
    </AuthSessionProvider>,
  );
  return api;
}

/**
 * 最後に送った一覧の取得の検索条件を返します。
 *
 * @param api - 偽の API
 * @returns 検索条件
 */
const lastQuery = (api: ReturnType<typeof fakeFetch>) => new URL(api.sent('GET', '/items').at(-1)!.url).searchParams;

describe('クローゼット', () => {
  it('アイテムを読み込んで出し、押すとアイテム詳細を開く', async () => {
    const api = await renderCloset(() =>
      json(200, { items: [summary(1, 'ブルーのニット', true), summary(2, 'デニム')], next_cursor: null }),
    );
    expect(await screen.findByRole('button', { name: 'ブルーのニット（お気に入り）' })).toBeOnTheScreen();
    expect(lastQuery(api).get('limit')).toBe('30');
    await fireEvent.press(screen.getByRole('button', { name: 'デニム' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/items/[id]', params: { id: '2' } });
  });

  it('キーワード・カテゴリー・お気に入りで絞り込んで読み込み直す', async () => {
    const api = await renderCloset(() => json(200, { items: [], next_cursor: null }));
    expect(await screen.findByText('アイテムを登録しましょう')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('アイテムを検索'), ' ニット ');
    await fireEvent.press(screen.getByRole('radio', { name: 'トップス' }));
    await fireEvent.press(screen.getByRole('button', { name: 'お気に入り' }));
    await waitFor(() => expect(lastQuery(api).get('is_favorite')).toBe('true'));
    expect(lastQuery(api).get('keyword')).toBe('ニット');
    expect(lastQuery(api).getAll('categories')).toEqual(['tops']);
    // 絞り込んで見つからないときは、登録の案内ではなく該当なしを出す
    expect(await screen.findByText('条件に合うアイテムがありません。')).toBeOnTheScreen();
  });

  it('アイテム詳細から戻ったら、読み込み中を出さずに一覧を読み込み直す', async () => {
    let respond: (() => void) | null = null;
    const api = await renderCloset(() =>
      respond === null
        ? json(200, { items: [summary(1, 'ブルーのニット'), summary(2, 'デニム')], next_cursor: 'c-2' })
        : new Promise<Response>((resolve) => {
            respond = () => resolve(json(200, { items: [summary(1, 'ブルーのニット', true)], next_cursor: null }));
          }),
    );
    expect(await screen.findByRole('button', { name: 'デニム' })).toBeOnTheScreen();
    respond = () => undefined;
    await act(async () => focusCallbacks.at(-1)!());
    await waitFor(() => expect(api.sent('GET', '/items')).toHaveLength(2));
    // 読み込み直すあいだも一覧を出したままにし、前のカーソルで続きを読み込めないようにする
    expect(screen.queryByLabelText('読み込み中')).toBeNull();
    expect(screen.getByRole('button', { name: 'デニム' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'さらに読み込む' })).toBeNull();
    await act(async () => respond!());
    expect(await screen.findByRole('button', { name: 'ブルーのニット（お気に入り）' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'デニム' })).toBeNull();
    expect(api.sent('GET', '/items')).toHaveLength(2);
  });

  it('戻ったときに読み込み直せなければ、一覧を残してエラーを出し、続きも読み込める', async () => {
    let fail = false;
    const api = await renderCloset((request) =>
      fail
        ? json(500, { message: 'internal_error' })
        : new URL(request.url).searchParams.get('cursor') === 'c-2'
          ? json(200, { items: [summary(2, 'デニム')], next_cursor: null })
          : json(200, { items: [summary(1, 'ブルーのニット')], next_cursor: 'c-2' }),
    );
    expect(await screen.findByRole('button', { name: 'さらに読み込む' })).toBeOnTheScreen();
    fail = true;
    await act(async () => focusCallbacks.at(-1)!());
    expect(await screen.findByRole('alert')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'ブルーのニット' })).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(screen.getByRole('button', { name: 'さらに読み込む' }));
    expect(await screen.findByRole('button', { name: 'デニム' })).toBeOnTheScreen();
    expect(new URL(api.sent('GET', '/items').at(-1)!.url).searchParams.get('cursor')).toBe('c-2');
  });

  it('はじめの読み込みの途中で戻り、読み込み直せなければ、エラーと再試行を出す', async () => {
    let calls = 0;
    const api = await renderCloset(() => {
      calls++;
      // はじめの読み込みは返らないまま、戻ったときの読み込み直しは失敗する
      return calls === 1 ? new Promise<Response>(() => undefined) : json(500, { message: 'internal_error' });
    });
    await waitFor(() => expect(api.sent('GET', '/items')).toHaveLength(1));
    await act(async () => focusCallbacks.at(-1)!());
    expect(await screen.findByRole('button', { name: '再試行' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('読み込み中')).toBeNull();
  });

  it('遷移元から渡されたカテゴリーで絞り込む', async () => {
    const api = await renderCloset(() => json(200, { items: [], next_cursor: null }), 'bottoms');
    await waitFor(() => expect(api.sent('GET', '/items')).toHaveLength(1));
    expect(lastQuery(api).getAll('categories')).toEqual(['bottoms']);
    expect(router.setParams).toHaveBeenCalledWith({ category: undefined });
  });

  it('続きをカーソルで読み込んで、後ろに足す', async () => {
    const api = await renderCloset((request) =>
      new URL(request.url).searchParams.get('cursor') === 'c-2'
        ? json(200, { items: [summary(2, 'デニム')], next_cursor: null })
        : json(200, { items: [summary(1, 'ブルーのニット')], next_cursor: 'c-2' }),
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'さらに読み込む' }));
    expect(await screen.findByRole('button', { name: 'デニム' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'ブルーのニット' })).toBeOnTheScreen();
    expect(lastQuery(api).get('cursor')).toBe('c-2');
    expect(screen.queryByRole('button', { name: 'さらに読み込む' })).toBeNull();
  });

  it('読み込めなければエラーを出し、再試行できる', async () => {
    let fail = true;
    await renderCloset(() =>
      fail
        ? json(500, { message: 'internal_error' })
        : json(200, { items: [summary(1, 'ブルーのニット')], next_cursor: null }),
    );
    const retry = await screen.findByRole('button', { name: '再試行' });
    fail = false;
    await fireEvent.press(retry);
    expect(await screen.findByRole('button', { name: 'ブルーのニット' })).toBeOnTheScreen();
  });
});
