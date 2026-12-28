/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/shared/components';

import { AuthProvider } from '../../../src/features/auth/hooks/AuthProvider';
import { ItemDetailScreen } from '../../../src/features/closet/components/ItemDetailScreen';
import { BASE, fakeFetch, type Handler, json } from '../../helpers/api';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/closet/item',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const ME = { login_provider: 'google', avatar_url: null };

const ITEM: Record<string, unknown> & { product: unknown; version: number } = {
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
  memo: '手洗い\n平干し',
  is_favorite: false,
  images: [
    { id: 70, url: 'https://images.test/70.jpg' },
    { id: 71, url: 'https://images.test/71.jpg' },
  ],
  product: null,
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

function renderDetail(routes: Record<string, Handler> = {}, id = '7') {
  window.history.replaceState(null, '', `/closet/item?id=${id}`);
  const { fetch, requests } = fakeFetch({
    'GET /auth/me': () => json(200, ME),
    'GET /items/7': () => json(200, ITEM),
    ...routes,
  });
  render(
    <AuthProvider baseUrl={BASE} fetch={fetch}>
      <ToastProvider>
        <ItemDetailScreen />
      </ToastProvider>
    </AuthProvider>,
  );
  const sent = (method: string, suffix: string) =>
    requests.filter((request) => request.method === method && new URL(request.url).pathname.endsWith(suffix));
  return { sent };
}

beforeEach(() => {
  router.replace.mockReset();
});

/** あとから応答を返せる応答。 */
function deferred() {
  let resolve: (response: Response) => void = () => undefined;
  const promise = new Promise<Response>((done) => (resolve = done));
  return { promise, resolve };
}

describe('表示', () => {
  it('属性・画像・着用の集計を出す（未設定は「未設定」）', async () => {
    renderDetail();
    expect(await screen.findByRole('heading', { name: 'ブルーのニット', level: 1 })).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: /ブルーのニット（/ })).toHaveLength(2);
    const info = screen.getByRole('heading', { name: 'アイテム情報' }).closest('section')!;
    expect(info).toHaveTextContent('ブルー');
    expect(info).toHaveTextContent('12,800 円');
    expect(info).toHaveTextContent('厚手');
    expect(info).toHaveTextContent('4 回');
    expect(within(info).getAllByText('未設定')).toHaveLength(2);
    expect(info).toHaveTextContent('手洗い');
  });

  it('ID が正しくなければ、見つからないと出す', async () => {
    renderDetail({}, 'abc');
    expect(await screen.findByRole('alert')).toHaveTextContent('対象が見つかりません');
  });

  it('削除されたアイテムは、見つからないと出す（再試行は出さない）', async () => {
    renderDetail({ 'GET /items/7': () => json(404, { message: 'not_found' }) });
    expect(await screen.findByRole('alert')).toHaveTextContent('対象が見つかりません');
    expect(screen.queryByRole('button', { name: '再試行' })).not.toBeInTheDocument();
  });
});

describe('お気に入り', () => {
  it('押したらすぐに表示を変え、値をそのまま送る', async () => {
    const response = deferred();
    const { sent } = renderDetail({ 'PATCH /items/7/favorite': () => response.promise });
    await userEvent.click(await screen.findByRole('button', { name: 'お気に入りに登録' }));
    // 応答を待たずに表示を変える、送っているあいだは、ほかの操作をしない
    expect(screen.getByRole('button', { name: 'お気に入りを解除' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '編集' })).toBeDisabled();
    response.resolve(json(200, { message: 'SUCCESS' }));
    await waitFor(() => expect(sent('PATCH', '/favorite')).toHaveLength(1));
    expect(await sent('PATCH', '/favorite')[0]!.json()).toEqual({ is_favorite: true });
  });

  it('失敗したら、表示を戻してエラーを出す', async () => {
    const response = deferred();
    renderDetail({ 'PATCH /items/7/favorite': () => response.promise });
    await userEvent.click(await screen.findByRole('button', { name: 'お気に入りに登録' }));
    expect(screen.getByRole('button', { name: 'お気に入りを解除' })).toHaveAttribute('aria-pressed', 'true');
    response.resolve(json(500, { message: 'internal_server_error' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('エラーが発生しました');
    expect(screen.getByRole('button', { name: 'お気に入りに登録' })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('編集', () => {
  it('変えた属性を、いまの画像とバージョンを付けて保存し、読み込み直す', async () => {
    let item = ITEM;
    const { sent } = renderDetail({
      'GET /items/7': () => json(200, item),
      'PUT /items/7/update': () => {
        item = { ...ITEM, name: '紺のニット', version: 3 };
        return json(200, { message: 'SUCCESS' });
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: '編集' }));
    const dialog = screen.getByRole('dialog', { name: 'アイテムの編集' });
    const name = within(dialog).getByLabelText(/アイテム名/);
    await userEvent.clear(name);
    await userEvent.type(name, '紺のニット');
    await userEvent.clear(within(dialog).getByLabelText('ブランド'));
    await userEvent.click(within(dialog).getByRole('button', { name: '保存する' }));

    expect(await screen.findByRole('heading', { name: '紺のニット', level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await sent('PUT', '/update')[0]!.json()).toEqual({
      name: '紺のニット',
      category: 'tops',
      color: 'blue',
      brand: null,
      purchase_price: 12800,
      purchase_date: '2026-11-03',
      pattern: null,
      material: 'ウール',
      thickness: 'thick',
      size: 'M',
      purchase_shop: null,
      memo: '手洗い\n平干し',
      images: [{ image_id: 70 }, { image_id: 71 }],
      version: 2,
    });
  });

  it('形式が正しくなければ、送らずに入力欄の下にエラーを出す（その他の項目も開く）', async () => {
    // その他の項目は、上限より長い値が保存されていたとき（上限を変えたときなど）
    const { sent } = renderDetail({ 'GET /items/7': () => json(200, { ...ITEM, size: 'X'.repeat(21) }) });
    await userEvent.click(await screen.findByRole('button', { name: '編集' }));
    const dialog = screen.getByRole('dialog', { name: 'アイテムの編集' });
    await userEvent.clear(within(dialog).getByLabelText(/アイテム名/));
    const price = within(dialog).getByLabelText('購入価格（円）');
    await userEvent.clear(price);
    await userEvent.type(price, '1.5');
    const size = within(dialog).getByLabelText('サイズ');
    expect(dialog.querySelector('details')).not.toHaveAttribute('open');
    await userEvent.click(within(dialog).getByRole('button', { name: '保存する' }));

    expect(within(dialog).getByLabelText(/アイテム名/)).toHaveAccessibleDescription('入力してください。');
    expect(price).toHaveAttribute('aria-invalid', 'true');
    expect(size).toHaveAccessibleDescription('長すぎます。');
    expect(dialog.querySelector('details')).toHaveAttribute('open');
    expect(sent('PUT', '/update')).toHaveLength(0);
  });

  it('ほかの操作で変わっていたら、最新の内容を読み込み直せる', async () => {
    let item = ITEM;
    renderDetail({
      'GET /items/7': () => json(200, item),
      'PUT /items/7/update': () => json(409, { message: 'version_conflict' }),
    });
    await userEvent.click(await screen.findByRole('button', { name: '編集' }));
    const dialog = screen.getByRole('dialog', { name: 'アイテムの編集' });
    await userEvent.click(within(dialog).getByRole('button', { name: '保存する' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('ほかの操作で内容が変わっています');
    item = { ...ITEM, name: '別の端末で変えた名前', version: 5 };
    await userEvent.click(within(dialog).getByRole('button', { name: '最新の内容を読み込む' }));
    // 入力欄が最新の内容になる
    await waitFor(() =>
      expect(within(screen.getByRole('dialog')).getByLabelText(/アイテム名/)).toHaveValue('別の端末で変えた名前'),
    );
  });
});

describe('削除', () => {
  it('確認してから、バージョンを付けて削除し、クローゼットへ戻る', async () => {
    const { sent } = renderDetail({ 'DELETE /items/7/delete': () => json(200, { message: 'SUCCESS' }) });
    await userEvent.click(await screen.findByRole('button', { name: 'アイテムを削除' }));
    expect(sent('DELETE', '/delete')).toHaveLength(0);
    await userEvent.click(
      within(screen.getByRole('dialog', { name: 'アイテムを削除' })).getByRole('button', { name: '削除する' }),
    );
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/closet'));
    expect(await sent('DELETE', '/delete')[0]!.json()).toEqual({ version: 2 });
  });
});

describe('商品情報', () => {
  it('上書きを確認してから取得し、出典と取得日を出す', async () => {
    const response = deferred();
    const { sent } = renderDetail({ 'POST /items/7/product/store': () => response.promise });
    await userEvent.click(await screen.findByRole('button', { name: '商品情報を取得' }));
    const dialog = screen.getByRole('dialog', { name: '商品情報を取得' });
    expect(dialog).toHaveTextContent('上書きします');
    // 確認するまでは取得しない
    expect(sent('POST', '/product/store')).toHaveLength(0);
    await userEvent.click(within(dialog).getByRole('button', { name: '取得して上書きする' }));
    // 取得しているあいだは、読み込みの表示を重ねる
    expect(await screen.findByText('商品情報を検索中…')).toBeVisible();
    response.resolve(json(200, { ...ITEM, name: 'ウールニット ブルー', product: PRODUCT, version: 3 }));
    await waitFor(() => expect(screen.queryByText('商品情報を検索中…')).not.toBeInTheDocument());

    const panel = (await screen.findByRole('heading', { name: '商品情報' })).closest('section')!;
    expect(panel).toHaveTextContent('出典：楽天市場（2026-12-27 取得）');
    expect(panel).toHaveTextContent('9,800 円（取得時点）');
    expect(within(panel).getByRole('link', { name: '楽天市場の商品ページを開く' })).toHaveAttribute(
      'href',
      PRODUCT.url,
    );
    expect(screen.getByRole('heading', { name: 'ウールニット ブルー', level: 1 })).toBeInTheDocument();
    expect(await sent('POST', '/product/store')[0]!.json()).toEqual({ version: 2 });
  });

  it('該当する商品がなければ、その旨を出す', async () => {
    renderDetail({ 'POST /items/7/product/store': () => json(404, { message: 'product_not_found' }) });
    await userEvent.click(await screen.findByRole('button', { name: '商品情報を取得' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '取得して上書きする' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('該当する商品が見つかりませんでした');
  });

  it('連携の解除は、基本情報が戻らない旨を確認してから行う', async () => {
    let item = { ...ITEM, product: PRODUCT as unknown };
    const { sent } = renderDetail({
      'GET /items/7': () => json(200, item),
      'DELETE /items/7/product/delete': () => {
        item = { ...item, product: null, version: 3 };
        return json(200, { message: 'SUCCESS' });
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: '商品情報の連携を解除' }));
    const dialog = screen.getByRole('dialog', { name: '商品情報の連携の解除' });
    expect(dialog).toHaveTextContent('元に戻りません');
    await userEvent.click(within(dialog).getByRole('button', { name: '解除する' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: '商品情報' })).not.toBeInTheDocument());
    expect(await sent('DELETE', '/product/delete')[0]!.json()).toEqual({ version: 2 });
  });

  it('ほかの操作を送っているあいだは、連携の解除を押せない', async () => {
    renderDetail({
      'GET /items/7': () => json(200, { ...ITEM, product: PRODUCT }),
      'PATCH /items/7/favorite': () => new Promise<Response>(() => undefined),
    });
    await userEvent.click(await screen.findByRole('button', { name: 'お気に入りに登録' }));
    expect(screen.getByRole('button', { name: '商品情報の連携を解除' })).toBeDisabled();
  });

  it('商品ページの URL が http・https でなければ、リンクにしない', async () => {
    renderDetail({ 'GET /items/7': () => json(200, { ...ITEM, product: { ...PRODUCT, url: 'javascript:alert(1)' } }) });
    const panel = (await screen.findByRole('heading', { name: '商品情報' })).closest('section')!;
    expect(within(panel).queryByRole('link')).not.toBeInTheDocument();
  });
});
