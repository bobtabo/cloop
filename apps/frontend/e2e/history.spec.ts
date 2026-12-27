/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { today } from '@cloop/shared';
import { expect, test } from '@playwright/test';

import { json, mockApi } from './support/api';

const ITEMS = [
  { id: 1, name: '白シャツ', category: 'tops', color: 'white', brand: null, is_favorite: false, image_url: null },
  { id: 2, name: 'デニム', category: 'bottoms', color: 'navy', brand: null, is_favorite: false, image_url: null },
];

test('着用履歴タブから登録し、詳細で評価する', async ({ page }) => {
  const date = today();
  const stored: unknown[] = [];
  const evaluations: unknown[] = [];
  let record: Record<string, unknown> | null = null;
  await mockApi(page, {
    handlers: {
      'GET /items': (route) => json(route, 200, { items: ITEMS, next_cursor: null }),
      'GET /wear-records': (route) => json(route, 200, { items: record ? [record] : [], next_cursor: null }),
      'POST /wear-records/store': (route) => {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        stored.push(body);
        record = {
          id: 5,
          worn_on: body.worn_on,
          region: body.region,
          scene: body.scene,
          items: [{ item_id: 1, item_name: '白シャツ', item_category: 'tops', image_url: null, is_deleted: false }],
          weather: {
            weather_condition: 'sunny',
            high_celsius: 18,
            low_celsius: 9,
            precipitation_mm: 0,
            humidity_percent: 40,
            wind_speed_mps: 3,
            observed_at: `${date}T03:00:00Z`,
          },
          version: 1,
          created_at: `${date}T10:00:00Z`,
          updated_at: `${date}T10:00:00Z`,
          feeling: null,
          satisfaction: null,
          memo: null,
        };
        return json(route, 200, record);
      },
      'GET /wear-records/5': (route) => json(route, 200, record),
      'PUT /wear-records/5/evaluation/update': (route) => {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        evaluations.push(body);
        record = { ...record, feeling: body.feeling, satisfaction: body.satisfaction, memo: body.memo, version: 2 };
        return json(route, 200, { message: 'SUCCESS' });
      },
    },
  });

  await page.goto('/history');
  await expect(page.getByText('着用した服を記録しましょう')).toBeVisible();
  await page.getByRole('link', { name: '記録' }).click();
  await expect(page).toHaveURL(/\/history\/new$/);
  await expect(page.getByLabel(/活動地域/)).toHaveValue('tokyo');
  await page.getByRole('button', { name: 'アイテムを選ぶ' }).click();
  await page.getByRole('checkbox', { name: /白シャツ/ }).check();
  await page.getByRole('button', { name: '決定' }).click();
  await page.getByRole('button', { name: '登録する' }).click();

  await expect(page).toHaveURL(/\/history\/record\?id=5$/);
  await expect(page.getByText('晴れ')).toBeVisible();
  await page.getByRole('button', { name: '評価する' }).click();
  const dialog = page.getByRole('dialog', { name: '評価する' });
  await dialog.getByText('ちょうど良かった').click();
  await dialog.getByRole('radio', { name: '星 4' }).click({ force: true });
  await dialog.getByRole('button', { name: '保存する' }).click();
  await expect(page.getByText('星 4（5 段階）')).toBeVisible();

  expect(stored).toEqual([
    {
      worn_on: date,
      region: 'tokyo',
      scene: null,
      item_ids: [1],
      feeling: null,
      satisfaction: null,
      memo: null,
    },
  ]);
  expect(evaluations).toEqual([{ feeling: 'comfortable', satisfaction: 4, memo: null, version: 1 }]);

  await page.getByRole('link', { name: '着用履歴' }).first().click();
  const list = page.getByRole('list', { name: '着用履歴' });
  await expect(list.getByRole('link')).toHaveCount(1);
  await expect(list.getByText('ちょうど良かった')).toBeVisible();
  await expect(list.getByText('未評価')).toHaveCount(0);
});
