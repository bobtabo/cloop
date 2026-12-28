/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category } from '@cloop/shared';
import { describe, expect, it } from 'vitest';

import { suggestionCacheKey } from '../../../src/application/suggestion/suggestion-service';
import { Item } from '../../../src/domain/item/entity/item';
import { ItemImage } from '../../../src/domain/item/entity/item-image';
import type { Job } from '../../../src/domain/job';
import type { SuggestedItem, SuggestionSet } from '../../../src/domain/suggestion';
import { UserSetting } from '../../../src/domain/user/entity/user-setting';
import { fakeAuthDeps, MemoryCache } from '../../helpers/auth-fakes';
import { MemoryJobQueue, MemoryJobStore } from '../../helpers/fakes';
import { memoryItemRepositories } from '../../helpers/item-fakes';
import { testApp } from '../../helpers/test-helpers';

/**
 * 日本時間 2026-12-27 の朝。
 * 今日は 12-27、明日は 12-28。
 */
const NOW = new Date('2026-12-27T08:00:00+09:00');

const item = (id: number, category: Category, imageKey: string | null = null): SuggestedItem => ({
  id,
  name: `アイテム ${id}`,
  category,
  imageKey,
});

const suggestionSet = (): SuggestionSet => ({
  suggestionId: 'suggestion-job-1',
  condition: { targetDate: '2026-12-27', region: 'tokyo', scene: 'work', wantedItemIds: [], avoidedItemIds: [3] },
  weather: {
    region: 'tokyo',
    date: '2026-12-27',
    weatherCondition: 'sunny',
    highCelsius: 12.5,
    lowCelsius: 3.1,
    precipitationProbability: 10,
    humidityPercent: 55,
    windSpeedMps: 2.4,
  },
  initial: {
    outfits: [{ items: [item(1, 'tops', 'items/1/a.jpg'), item(2, 'bottoms')], reason: '初回の理由' }],
    candidates: [{ category: 'tops', items: [item(1, 'tops', 'items/1/a.jpg')] }],
  },
  latest: {
    outfits: [
      { items: [item(4, 'tops'), item(2, 'bottoms')], reason: '直前の理由（削除済みのアイテムを含む）' },
      { items: [item(1, 'tops', 'items/1/a.jpg'), item(2, 'bottoms')], reason: '直前の理由' },
    ],
    candidates: [{ category: 'tops', items: [item(4, 'tops'), item(1, 'tops', 'items/1/a.jpg')] }],
  },
});

async function setup(options: { region?: 'tokyo' | null; set?: SuggestionSet } = {}) {
  const auth = fakeAuthDeps(() => NOW);
  auth.store.settings.set(
    1,
    new UserSetting({
      userId: 1,
      region: options.region === undefined ? 'tokyo' : options.region,
      temperatureTendency: 'normal',
      lifestyle: null,
      version: 1,
      updatedAt: NOW,
    }),
  );
  const repos = memoryItemRepositories();
  // 1: tops, 2: bottoms, 3: outer, 4: 論理削除済み、5: ほかのユーザー
  for (const [userId, category] of [
    [1, 'tops'],
    [1, 'bottoms'],
    [1, 'outer'],
    [1, 'tops'],
    [2, 'tops'],
  ] as const) {
    await repos.items.create(
      Item.create(
        userId,
        {
          name: `アイテム ${repos.items.rows.length + 1}`,
          category,
          color: null,
          pattern: null,
          material: null,
          thickness: null,
          size: null,
          brand: null,
          purchasePrice: null,
          purchaseDate: null,
          purchaseShop: null,
          memo: null,
        },
        NOW,
      ),
    );
  }
  repos.items.rows.find((row) => row.id === 4)!.deletedAt = NOW;
  await repos.itemImages.create([
    new ItemImage({ id: null, itemId: 1, storageKey: 'items/1/a.jpg', sortOrder: 0, createdAt: NOW }),
  ]);
  const cache = new MemoryCache(() => NOW);
  if (options.set) await cache.set(suggestionCacheKey(1), options.set, 3600);
  const jobStore = new MemoryJobStore();
  const jobQueue = new MemoryJobQueue();
  const { app } = testApp({ auth, ...repos, sharedCache: cache, jobStore, jobQueue, now: () => NOW });
  const request = (method: string, path: string, body?: unknown, user = '1') =>
    app.request(`/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Test-User': user },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { request, cache, jobStore, jobQueue };
}

describe('POST /api/suggestions/store', () => {
  it('条件を確かめて提案のジョブを登録し、202 を返す（活動地域は省略時に利用設定の値にする）', async () => {
    const { request, jobStore, jobQueue } = await setup();
    const res = await request('POST', '/suggestions/store', {
      target_date: '2026-12-28',
      scene: 'holiday',
      wanted_item_ids: [1],
      avoided_item_ids: [3],
    });
    expect(res.status).toBe(202);
    const json = (await res.json()) as { job_id: string; status: string };
    expect(json.status).toBe('queued');
    expect(jobQueue.messages).toEqual([{ jobId: json.job_id, userId: 1, type: 'suggestion', requestId: 'req-test' }]);
    expect((await jobStore.get(1, json.job_id))!.payload).toEqual({
      condition: {
        targetDate: '2026-12-28',
        region: 'tokyo',
        scene: 'holiday',
        wantedItemIds: [1],
        avoidedItemIds: [3],
      },
    });
  });

  it.each([
    ['対象日が今日・明日でない', { target_date: '2026-12-29' }, 'date_out_of_range'],
    [
      '着たいアイテムと避けたいアイテムが重なる',
      { target_date: '2026-12-27', wanted_item_ids: [1], avoided_item_ids: [1] },
      'conflicting_items',
    ],
    ['論理削除済みのアイテムを指定した', { target_date: '2026-12-27', wanted_item_ids: [4] }, 'invalid_item'],
    ['ほかのユーザーのアイテムを指定した', { target_date: '2026-12-27', avoided_item_ids: [5] }, 'invalid_item'],
  ])('%s ときは 400', async (_, body, message) => {
    const { request, jobQueue } = await setup();
    const res = await request('POST', '/suggestions/store', body);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message });
    expect(jobQueue.messages).toHaveLength(0);
  });

  it('活動地域が指定も利用設定もないときは 400（region_not_set）、指定すればそれを使う', async () => {
    const { request, jobStore } = await setup({ region: null });
    const missing = await request('POST', '/suggestions/store', { target_date: '2026-12-27' });
    expect(await missing.json()).toEqual({ message: 'region_not_set' });
    const res = await request('POST', '/suggestions/store', { target_date: '2026-12-27', region: 'osaka' });
    const { job_id: jobId } = (await res.json()) as { job_id: string };
    expect((await jobStore.get(1, jobId))!.payload).toMatchObject({ condition: { region: 'osaka' } });
  });

  it('形式の誤りは 400（validation_error）', async () => {
    const { request } = await setup();
    const res = await request('POST', '/suggestions/store', { scene: 'party' });
    expect(await res.json()).toMatchObject({ message: 'validation_error' });
  });
});

describe('POST /api/suggestion-regenerations/store', () => {
  it('対象が直前の提案結果にあれば、再提案のジョブを登録して 202 を返す（案の番号は表示と同じ、いまのアイテムで確かめた後の番号）', async () => {
    const { request, jobStore, jobQueue } = await setup({ set: suggestionSet() });
    // 保持している案 0 は削除済みのアイテムを含むため、表示では案 1 が案 0 になる
    const res = await request('POST', '/suggestion-regenerations/store', {
      pattern: 'keep_items',
      outfit_index: 0,
      item_ids: [1],
    });
    expect(res.status).toBe(202);
    const { job_id: jobId } = (await res.json()) as { job_id: string };
    expect(jobQueue.messages[0]).toMatchObject({ type: 'suggestion_regeneration' });
    expect((await jobStore.get(1, jobId))!.payload).toEqual({
      suggestionId: 'suggestion-job-1',
      regeneration: { pattern: 'keep_items', outfitIndex: 0, itemIds: [1] },
    });
    const category = await request('POST', '/suggestion-regenerations/store', {
      pattern: 'category',
      category: 'shoes',
    });
    expect(category.status).toBe(202);
  });

  it('対象の案・アイテムが直前の提案結果になければ 400（invalid_regeneration_target）', async () => {
    const { request } = await setup({ set: suggestionSet() });
    for (const body of [
      { pattern: 'change_items', outfit_index: 1, item_ids: [1] },
      { pattern: 'change_items', outfit_index: 0, item_ids: [4] },
      { pattern: 'change_items', outfit_index: 0, item_ids: [3] },
    ]) {
      const res = await request('POST', '/suggestion-regenerations/store', body);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ message: 'invalid_regeneration_target' });
    }
  });

  it('提案結果がなければ 404、パターンに要る項目がなければ 400（validation_error）', async () => {
    const { request } = await setup();
    expect((await request('POST', '/suggestion-regenerations/store', { pattern: 'all' })).status).toBe(404);
    const invalid = await request('POST', '/suggestion-regenerations/store', { pattern: 'keep_items' });
    expect(await invalid.json()).toMatchObject({ message: 'validation_error' });
  });
});

describe('PATCH /api/suggestions/revert', () => {
  it('直前の提案結果を初回の提案結果に戻す。提案結果がなければ 404', async () => {
    const { request, cache } = await setup({ set: suggestionSet() });
    const res = await request('PATCH', '/suggestions/revert');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: 'SUCCESS' });
    const set = await cache.get<SuggestionSet>(suggestionCacheKey(1));
    expect(set!.latest).toEqual(set!.initial);

    const empty = await setup();
    expect((await empty.request('PATCH', '/suggestions/revert')).status).toBe(404);
  });
});

describe('GET /api/suggestions/current', () => {
  it('いまのアイテムで確かめてから、代表画像の署名付き URL を付けて返す', async () => {
    const { request } = await setup({ set: suggestionSet() });
    const res = await request('GET', '/suggestions/current');
    expect(res.status).toBe(200);
    const image = 'https://images.example.test/items/1/a.jpg?expires=3600';
    expect(await res.json()).toEqual({
      condition: {
        target_date: '2026-12-27',
        region: 'tokyo',
        scene: 'work',
        wanted_item_ids: [],
        avoided_item_ids: [3],
      },
      weather: {
        region: 'tokyo',
        date: '2026-12-27',
        weather_condition: 'sunny',
        high_celsius: 12.5,
        low_celsius: 3.1,
        precipitation_probability: 10,
        humidity_percent: 55,
        wind_speed_mps: 2.4,
      },
      initial: {
        outfits: [
          {
            items: [
              { id: 1, name: 'アイテム 1', category: 'tops', image_url: image },
              { id: 2, name: 'アイテム 2', category: 'bottoms', image_url: null },
            ],
            reason: '初回の理由',
          },
        ],
        candidates: [{ category: 'tops', items: [{ id: 1, name: 'アイテム 1', category: 'tops', image_url: image }] }],
      },
      latest: {
        outfits: [
          {
            items: [
              { id: 1, name: 'アイテム 1', category: 'tops', image_url: image },
              { id: 2, name: 'アイテム 2', category: 'bottoms', image_url: null },
            ],
            reason: '直前の理由',
          },
        ],
        candidates: [{ category: 'tops', items: [{ id: 1, name: 'アイテム 1', category: 'tops', image_url: image }] }],
      },
    });
  });

  it('提案結果がない・ほかのユーザーは 404', async () => {
    const { request } = await setup({ set: suggestionSet() });
    expect((await request('GET', '/suggestions/current', undefined, '2')).status).toBe(404);
  });
});

describe('GET /api/jobs/{job_id}（提案の結果）', () => {
  it('提案結果を、代表画像の署名付き URL を付けた SuggestionSet の形で返す', async () => {
    const { request, jobStore } = await setup();
    const job: Job = {
      jobId: '0f8e3c2a-1b2c-4d3e-8f90-123456789abc',
      userId: 1,
      type: 'suggestion',
      status: 'completed',
      payload: {},
      result: suggestionSet(),
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    };
    await jobStore.create(job);
    const res = await request('GET', `/jobs/${job.jobId}`);
    const json = (await res.json()) as { result: { latest: { outfits: { items: unknown[] }[] } } };
    expect(json).toMatchObject({ job_id: job.jobId, type: 'suggestion', status: 'completed' });
    expect(json.result.latest.outfits[1]!.items[0]).toEqual({
      id: 1,
      name: 'アイテム 1',
      category: 'tops',
      image_url: 'https://images.example.test/items/1/a.jpg?expires=3600',
    });
  });
});
