/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { expect, test } from '@playwright/test';

import { json, mockApi } from './support/api';

/** 4×2 画素の PNG（ブラウザで JPEG に変換できる、本物の画像）。 */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAEElEQVR4nGM4YWQERwzIHAB+qglhzEG8IAAAAABJRU5ErkJggg==',
  'base64',
);

const DETECTED = [
  { name: 'ブルーのニット', category: 'tops', color: 'blue', image_keys: ['uploads/1/0.jpg'], image_urls: [] },
];

test('画像を選んで解析し、確認してから登録する', async ({ page }) => {
  const stored: unknown[] = [];
  const uploaded: string[] = [];
  let polls = 0;
  await mockApi(page, {
    handlers: {
      'POST /uploads/store': (route) =>
        json(route, 200, {
          data: [
            {
              image_key: 'uploads/1/0.jpg',
              url: 'https://storage.e2e.test/upload',
              fields: { key: 'uploads/1/0.jpg' },
              expires_at: '2026-12-27T00:05:00Z',
            },
          ],
        }),
      'POST /item-analyses/store': (route) => json(route, 202, { job_id: 'job-1', status: 'queued' }),
      'GET /jobs/job-1': (route) =>
        ++polls < 2
          ? json(route, 200, { job_id: 'job-1', type: 'item_analysis', status: 'processing' })
          : json(route, 200, {
              job_id: 'job-1',
              type: 'item_analysis',
              status: 'completed',
              result: { detected_items: DETECTED },
            }),
      'POST /items/store': (route) => {
        stored.push(route.request().postDataJSON());
        return json(route, 200, { data: [{ id: 1 }] });
      },
      'GET /items': (route) => json(route, 200, { items: [], next_cursor: null }),
    },
  });
  // ストレージへの直接のアップロード（署名付き POST）
  await page.route('https://storage.e2e.test/**', async (route) => {
    const body = route.request().postDataBuffer() ?? Buffer.alloc(0);
    // 宣言した形式だけでなく、中身も JPEG（SOI マーカー FF D8 FF）であること
    const declared = body.toString('latin1').includes('Content-Type: image/jpeg');
    const bytes = body.includes(Buffer.from([0xff, 0xd8, 0xff]));
    uploaded.push(declared && bytes ? 'jpeg' : 'other');
    await route.fulfill({ status: 204 });
  });

  await page.goto('/closet');
  await page.getByText('アイテムを登録しましょう').waitFor();
  await page.getByRole('link', { name: 'アイテムを登録する' }).click();
  await expect(page).toHaveURL(/\/closet\/new$/);

  await page.getByLabel('画像を選択').setInputFiles({ name: 'closet.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('heading', { name: '画像の確認' })).toBeVisible();
  await page.getByRole('button', { name: '解析する' }).click();
  await expect(page.getByRole('heading', { name: 'AI が解析しています' })).toBeVisible();

  await expect(page.getByRole('heading', { name: '登録するアイテムの選択' })).toBeVisible({ timeout: 15_000 });
  // ブラウザで JPEG に変換してから送っている
  expect(uploaded).toEqual(['jpeg']);
  await page.getByRole('button', { name: '1 件の情報を確認する' }).click();
  await page.getByLabel('ブランド').fill('cloop');
  await page.getByRole('button', { name: '1 件を登録する' }).click();

  await expect(page.getByRole('heading', { name: '1 件のアイテムを登録しました' })).toBeVisible();
  expect(stored).toEqual([
    { items: [expect.objectContaining({ name: 'ブルーのニット', brand: 'cloop', image_keys: ['uploads/1/0.jpg'] })] },
  ]);
  await page.getByRole('link', { name: 'クローゼットを見る' }).click();
  await expect(page).toHaveURL(/\/closet$/);
});
