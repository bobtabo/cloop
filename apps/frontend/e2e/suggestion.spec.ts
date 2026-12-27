/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { today } from '@cloop/shared';
import { expect, test } from '@playwright/test';

import { json, mockApi } from './support/api';

const item = (id: number, name: string, category: string) => ({ id, name, category, image_url: null });

const SUGGESTION = {
  outfits: [
    {
      items: [item(1, '白シャツ', 'tops'), item(2, 'デニム', 'bottoms')],
      reason: '晴れて暖かいため、軽い服装にしました。',
    },
  ],
  candidates: [{ category: 'tops', items: [item(1, '白シャツ', 'tops'), item(4, 'ニット', 'tops')] }],
};

test('ホームから提案し、候補を差し替えて着用履歴に登録する', async ({ page }) => {
  const date = today();
  const weather = { region: 'tokyo', date, weather_condition: 'sunny', high_celsius: 20, low_celsius: 11 };
  const records: unknown[] = [];
  let polls = 0;
  await mockApi(page, {
    handlers: {
      'GET /weather/forecast': (route) => json(route, 200, weather),
      'GET /suggestions/current': (route) => json(route, 404, { message: 'not_found' }),
      'POST /suggestions/store': (route) => json(route, 202, { job_id: 'job-1', status: 'queued' }),
      'GET /jobs/job-1': (route) =>
        ++polls < 2
          ? json(route, 200, { job_id: 'job-1', type: 'suggestion', status: 'processing' })
          : json(route, 200, {
              job_id: 'job-1',
              type: 'suggestion',
              status: 'completed',
              result: {
                condition: {
                  target_date: date,
                  region: 'tokyo',
                  scene: null,
                  wanted_item_ids: [],
                  avoided_item_ids: [],
                },
                weather,
                initial: SUGGESTION,
                latest: SUGGESTION,
              },
            }),
      'POST /wear-records/store': (route) => {
        records.push(route.request().postDataJSON());
        return json(route, 200, { id: 1 });
      },
    },
  });

  await page.goto('/home');
  await expect(page.getByText('晴れ')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open-Meteo' })).toBeVisible();
  await page.getByRole('link', { name: 'コーディネートを提案' }).click();
  await expect(page).toHaveURL(/\/suggest$/);
  await expect(page.getByLabel('活動地域')).toHaveValue('tokyo');
  await page.getByRole('button', { name: '提案する' }).click();

  await expect(page.getByRole('heading', { name: '提案結果' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('晴れて暖かいため、軽い服装にしました。')).toBeVisible();
  await page.getByRole('region', { name: 'トップスの候補' }).getByRole('button', { name: 'ニット' }).click();
  await page.getByRole('button', { name: 'この服装を着用履歴に登録' }).click();
  await page.getByText('ちょうど良かった').click();
  await page.getByRole('button', { name: '登録する' }).click();

  await expect(page.getByRole('heading', { name: '着用履歴に登録しました' })).toBeVisible();
  expect(records).toEqual([
    {
      worn_on: date,
      region: 'tokyo',
      scene: null,
      item_ids: [4, 2],
      feeling: 'comfortable',
      satisfaction: null,
      memo: null,
    },
  ]);
});
