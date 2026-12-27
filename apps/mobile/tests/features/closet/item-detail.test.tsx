/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMemoryTokenStore, errorMessages } from '@cloop/api';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Linking } from 'react-native';

import { ToastProvider } from '@/shared/components';

import { AuthSessionProvider } from '../../../src/features/auth/hooks/AuthSessionProvider';
import { ItemDetailScreen } from '../../../src/features/closet/components/ItemDetailScreen';
import { PURCHASE_DATE_ERROR } from '../../../src/features/closet/hooks/useItemForm';
import { BASE, fakeFetch, json, type Handler } from '../../helpers/api';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), navigate: jest.fn() },
}));
jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: () => true }));

const ITEM = {
  id: 7,
  name: 'ブルーのニット',
  category: 'tops',
  color: 'blue',
  pattern: null,
  material: 'ウール',
  thickness: 'thick',
  size: 'M',
  brand: 'cloop',
  purchase_price: 12800,
  purchase_date: '2026-11-03',
  purchase_shop: null,
  memo: null,
  is_favorite: false,
  images: [
    { id: 70, url: 'https://images.test/70.jpg' },
    { id: 71, url: 'https://images.test/71.jpg' },
  ],
  product: null as unknown,
  last_worn_on: '2026-12-20',
  wear_count: 4,
  version: 2,
  created_at: '2026-11-03T00:00:00Z',
  updated_at: '2026-11-03T00:00:00Z',
};

const PRODUCT = {
  service: 'rakuten',
  product_name: 'ウールニット ブルー',
  price: 9800,
  shop_name: 'cloop ストア',
  url: 'https://item.rakuten.test/knit',
  fetched_at: '2026-12-26T15:30:00Z',
};

async function renderDetail(routes: Record<string, Handler> = {}, id = '7') {
  const api = fakeFetch({ 'GET /items/7': () => json(200, ITEM), ...routes });
  await render(
    <AuthSessionProvider
      baseUrl={BASE}
      fetch={api.fetch}
      tokenStore={createMemoryTokenStore({ userId: 1, accessToken: 'jwt-1' })}
    >
      <ToastProvider>
        <ItemDetailScreen id={id} />
      </ToastProvider>
    </AuthSessionProvider>,
  );
  return api;
}

/**
 * 送った本文を読みます。
 *
 * @param api - 偽の API
 * @param method - メソッド
 * @param path - パス
 * @returns 本文
 */
const bodyOf = async (api: ReturnType<typeof fakeFetch>, method: string, path: string) =>
  (await api.sent(method, path)[0]!.json()) as Record<string, unknown>;

describe('アイテム詳細', () => {
  it('アイテムの属性を出す（その他の項目は値のあるものだけ）', async () => {
    await renderDetail();
    expect(await screen.findByRole('header', { name: 'ブルーのニット' })).toBeOnTheScreen();
    expect(screen.getByText('ブルー')).toBeOnTheScreen();
    expect(screen.getByText('¥12,800')).toBeOnTheScreen();
    expect(screen.getByText('2026年11月3日')).toBeOnTheScreen();
    expect(screen.getByText('厚手')).toBeOnTheScreen();
    expect(screen.getByText('4回')).toBeOnTheScreen();
    expect(screen.queryByText('柄')).toBeNull();
    expect(screen.queryByText('商品情報')).toBeNull();
  });

  it('見つからなければ、その旨を出す', async () => {
    await renderDetail({ 'GET /items/7': () => json(404, { message: 'not_found' }) });
    expect(await screen.findByText(errorMessages.not_found)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: '再試行' })).toBeNull();
  });

  it('URL の ID が正しくなければ、読み込まずに見つからない旨を出す', async () => {
    const api = await renderDetail({}, 'abc');
    expect(screen.getByText(errorMessages.not_found)).toBeOnTheScreen();
    expect(api.requests.filter((request) => new URL(request.url).pathname.startsWith('/api/items'))).toHaveLength(0);
  });

  it('お気に入りを切り替える', async () => {
    const api = await renderDetail({ 'PATCH /items/7/favorite': () => json(200, { message: 'ok' }) });
    await fireEvent.press(await screen.findByRole('button', { name: 'お気に入り' }));
    await waitFor(() => expect(api.sent('PATCH', '/items/7/favorite')).toHaveLength(1));
    expect(await bodyOf(api, 'PATCH', '/items/7/favorite')).toEqual({ is_favorite: true });
    expect(screen.getByRole('button', { name: 'お気に入り' })).toBeSelected();
  });

  it('お気に入りを送れなければ、表示を戻してエラーを出す', async () => {
    await renderDetail({ 'PATCH /items/7/favorite': () => json(500, { message: 'internal_error' }) });
    await fireEvent.press(await screen.findByRole('button', { name: 'お気に入り' }));
    expect(await screen.findByRole('alert')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'お気に入り' })).not.toBeSelected();
  });

  it('編集して、画像の並びとバージョンを付けて保存する', async () => {
    const api = await renderDetail({ 'PUT /items/7/update': () => json(200, { message: 'ok' }) });
    await fireEvent.press(await screen.findByRole('button', { name: '編集' }));
    // 値の入ったその他の項目があれば、はじめから開いている
    expect(screen.getByRole('button', { name: 'その他の項目' })).toBeExpanded();
    await fireEvent.changeText(screen.getByLabelText('アイテム名'), ' 青いニット ');
    await fireEvent.changeText(screen.getByLabelText('サイズ'), '');
    await fireEvent.changeText(screen.getByLabelText('購入日（年/月/日）'), '2026/1/5');
    await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
    await waitFor(() => expect(api.sent('PUT', '/items/7/update')).toHaveLength(1));
    expect(await bodyOf(api, 'PUT', '/items/7/update')).toEqual({
      name: '青いニット',
      category: 'tops',
      color: 'blue',
      brand: 'cloop',
      purchase_price: 12800,
      purchase_date: '2026-01-05',
      pattern: null,
      material: 'ウール',
      thickness: 'thick',
      size: null,
      purchase_shop: null,
      memo: null,
      images: [{ image_id: 70 }, { image_id: 71 }],
      version: 2,
    });
    expect(await screen.findByText('アイテムを保存しました')).toBeOnTheScreen();
    // 保存したら読み込み直す
    await waitFor(() => expect(api.sent('GET', '/items/7')).toHaveLength(2));
  });

  it('購入日が未来なら、送らずに入力欄の下にエラーを出す', async () => {
    const api = await renderDetail();
    await fireEvent.press(await screen.findByRole('button', { name: '編集' }));
    await fireEvent.changeText(screen.getByLabelText('購入日（年/月/日）'), '2999/01/01');
    await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
    expect(await screen.findByText(PURCHASE_DATE_ERROR)).toBeOnTheScreen();
    expect(api.sent('PUT', '/items/7/update')).toHaveLength(0);
  });

  it('保存が競合したら、ダイアログの中にエラーを出す', async () => {
    await renderDetail({ 'PUT /items/7/update': () => json(409, { message: 'version_conflict' }) });
    await fireEvent.press(await screen.findByRole('button', { name: '編集' }));
    await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
    expect(await screen.findAllByText(errorMessages.version_conflict)).not.toHaveLength(0);
    expect(screen.getByRole('button', { name: '保存する' })).toBeOnTheScreen();
    // 閉じたあとも、最新の内容を読み込める
    await fireEvent.press(screen.getAllByRole('button', { name: '閉じる' })[0]!);
    expect(screen.getByRole('button', { name: '最新の内容を読み込む' })).toBeOnTheScreen();
  });

  it('保存が競合したら、ダイアログの中から最新の内容を読み込み、入力欄も戻す', async () => {
    let name = 'ブルーのニット';
    await renderDetail({
      'GET /items/7': () => json(200, { ...ITEM, name, version: name === 'ブルーのニット' ? 2 : 3 }),
      'PUT /items/7/update': () => json(409, { message: 'version_conflict' }),
    });
    await fireEvent.press(await screen.findByRole('button', { name: '編集' }));
    await fireEvent.changeText(screen.getByLabelText('アイテム名'), '青いニット');
    await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
    name = 'ネイビーのニット';
    const reloads = await screen.findAllByRole('button', { name: '最新の内容を読み込む' });
    await fireEvent.press(reloads.at(-1)!);
    await waitFor(() => expect(screen.getByLabelText('アイテム名')).toHaveDisplayValue('ネイビーのニット'));
    expect(screen.queryByText(errorMessages.version_conflict)).toBeNull();
  });

  it('入力を直したら、その項目のエラーを消す', async () => {
    await renderDetail();
    await fireEvent.press(await screen.findByRole('button', { name: '編集' }));
    await fireEvent.changeText(screen.getByLabelText('購入日（年/月/日）'), '2999/01/01');
    await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
    expect(await screen.findByText(PURCHASE_DATE_ERROR)).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('購入日（年/月/日）'), '2026/01/01');
    expect(screen.queryByText(PURCHASE_DATE_ERROR)).toBeNull();
  });

  it('確認してから、バージョンを付けて削除する', async () => {
    const api = await renderDetail({ 'DELETE /items/7/delete': () => json(200, { message: 'ok' }) });
    await fireEvent.press(await screen.findByRole('button', { name: 'アイテムのメニュー' }));
    await fireEvent.press(screen.getByRole('button', { name: 'アイテムを削除' }));
    await fireEvent.press(screen.getByRole('button', { name: '削除する' }));
    await waitFor(() => expect(router.navigate).toHaveBeenCalledWith('/closet'));
    expect(await bodyOf(api, 'DELETE', '/items/7/delete')).toEqual({ version: 2 });
  });

  it('商品情報を取得して、出典を付けて出し、商品ページを開ける', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const api = await renderDetail({
      'POST /items/7/product/store': () => json(200, { ...ITEM, product: PRODUCT, version: 3 }),
    });
    await fireEvent.press(await screen.findByRole('button', { name: '商品情報を取得' }));
    await fireEvent.press(screen.getByRole('button', { name: '取得して上書きする' }));
    expect(await screen.findByText('ウールニット ブルー')).toBeOnTheScreen();
    expect(await bodyOf(api, 'POST', '/items/7/product/store')).toEqual({ version: 2 });
    expect(screen.getByText(/出典：楽天市場（2026年12月27日 取得）/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: '楽天市場の商品ページを開く' }));
    expect(openURL).toHaveBeenCalledWith('https://item.rakuten.test/knit');
  });

  it('商品ページの URL が http・https でなければ、リンクを出さない', async () => {
    await renderDetail({
      'GET /items/7': () => json(200, { ...ITEM, product: { ...PRODUCT, url: 'javascript:alert(1)' } }),
    });
    expect(await screen.findByText('ウールニット ブルー')).toBeOnTheScreen();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('商品情報が見つからなければ、その旨を出す', async () => {
    await renderDetail({ 'POST /items/7/product/store': () => json(404, { message: 'product_not_found' }) });
    await fireEvent.press(await screen.findByRole('button', { name: '商品情報を取得' }));
    await fireEvent.press(screen.getByRole('button', { name: '取得して上書きする' }));
    expect(await screen.findByText(errorMessages.product_not_found)).toBeOnTheScreen();
  });

  it('確認してから商品情報の連携を解除し、競合したら最新の内容を読み込める', async () => {
    let conflict = true;
    let version = 2;
    const api = await renderDetail({
      'GET /items/7': () => json(200, { ...ITEM, product: PRODUCT, version }),
      'DELETE /items/7/product/delete': () =>
        conflict ? json(409, { message: 'version_conflict' }) : json(200, { message: 'ok' }),
    });
    await fireEvent.press(await screen.findByRole('button', { name: '商品情報の連携を解除' }));
    expect(screen.getByText(/上書きしたアイテム情報は元に戻りません/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '解除する' }));
    expect(await screen.findByText(errorMessages.version_conflict)).toBeOnTheScreen();
    version = 3;
    await fireEvent.press(screen.getByRole('button', { name: '最新の内容を読み込む' }));
    await waitFor(() => expect(screen.queryByText(errorMessages.version_conflict)).toBeNull());

    conflict = false;
    await fireEvent.press(screen.getByRole('button', { name: '商品情報の連携を解除' }));
    await fireEvent.press(screen.getByRole('button', { name: '解除する' }));
    expect(await screen.findByText('商品情報の連携を解除しました')).toBeOnTheScreen();
    // 読み込み直した最新のバージョンで送る
    expect(await api.sent('DELETE', '/items/7/product/delete')[1]!.json()).toEqual({ version: 3 });
  });
});
