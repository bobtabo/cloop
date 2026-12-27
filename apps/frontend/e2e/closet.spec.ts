/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { expect, test } from '@playwright/test';

import { json, mockApi } from './support/api';

const ITEM = {
  id: 7,
  name: 'ブルーのニット',
  category: 'tops',
  color: 'blue',
  pattern: null,
  material: null,
  thickness: null,
  size: null,
  brand: 'cloop',
  purchase_price: null,
  purchase_date: null,
  purchase_shop: null,
  memo: null,
  is_favorite: false,
  images: [],
  product: null,
  last_worn_on: null,
  wear_count: 0,
  version: 1,
  created_at: '2026-11-03T00:00:00Z',
  updated_at: '2026-11-03T00:00:00Z',
};

test.describe('クローゼット', () => {
  test('一覧から詳細を開き、編集して保存できる', async ({ page }) => {
    let item: Omit<typeof ITEM, 'memo'> & { memo: string | null } = ITEM;
    const updates: unknown[] = [];
    await mockApi(page, {
      handlers: {
        'GET /items': (route) =>
          json(route, 200, {
            items: [
              {
                id: 7,
                name: item.name,
                category: 'tops',
                color: 'blue',
                brand: 'cloop',
                is_favorite: false,
                image_url: null,
              },
            ],
            next_cursor: null,
          }),
        'GET /items/7': (route) => json(route, 200, item),
        'PUT /items/7/update': (route) => {
          const body = route.request().postDataJSON() as { name: string; memo: string | null };
          updates.push(body);
          item = { ...item, name: body.name, memo: body.memo, version: item.version + 1 };
          return json(route, 200, { message: 'SUCCESS' });
        },
      },
    });

    await page.goto('/closet');
    await page.getByRole('link', { name: /ブルーのニット/ }).click();
    await expect(page).toHaveURL(/\/closet\/item\?id=7$/);
    await expect(page.getByRole('heading', { name: 'ブルーのニット', level: 1 })).toBeVisible();
    // 詳細を開いていても、クローゼットのタブを選んだ状態にする
    await expect(
      page.getByRole('navigation', { name: 'メインメニュー' }).getByRole('link', { name: 'クローゼット' }),
    ).toHaveAttribute('aria-current', 'page');

    await page.getByRole('button', { name: '編集' }).click();
    const dialog = page.getByRole('dialog', { name: 'アイテムの編集' });
    await dialog.getByLabel(/アイテム名/).fill('紺のニット');
    await dialog.getByText('その他の項目').click();
    await dialog.getByLabel('メモ').fill('手洗い');
    await dialog.getByRole('button', { name: '保存する' }).click();

    await expect(page.getByRole('heading', { name: '紺のニット', level: 1 })).toBeVisible();
    await expect(page.getByText('アイテムを保存しました')).toBeVisible();
    expect(updates).toEqual([expect.objectContaining({ name: '紺のニット', memo: '手洗い', images: [], version: 1 })]);

    await page.getByRole('link', { name: 'クローゼットへ戻る' }).click();
    await expect(page.getByRole('link', { name: /紺のニット/ })).toBeVisible();
  });

  test('アイテムがなければ、登録を案内する', async ({ page }) => {
    await mockApi(page, { handlers: { 'GET /items': (route) => json(route, 200, { items: [], next_cursor: null }) } });
    await page.goto('/closet');
    await expect(page.getByText('アイテムを登録しましょう')).toBeVisible();
  });
});
