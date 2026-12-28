/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category } from '@cloop/shared';
import { describe, expect, it } from 'vitest';

import { Item } from '../../../src/domain/item/entity/item';
import { ItemImage } from '../../../src/domain/item/entity/item-image';
import { MemoryImageStorage, FakeWeatherProvider } from '../../helpers/fakes';
import { memoryItemRepositories } from '../../helpers/item-fakes';
import { testApp } from '../../helpers/test-helpers';

/**
 * 日本時間 2026-12-27 の朝。
 * 今日は 12-27。
 */
const NOW = new Date('2026-12-27T08:00:00+09:00');
const IMAGE = 'https://images.example.test/items/1/a.jpg?expires=3600';

type WearRecordJson = {
  id: number;
  version: number;
  items: { item_id: number; item_name: string; is_deleted: boolean; image_url: string | null }[];
  weather: Record<string, unknown>;
};

async function setup() {
  const repos = memoryItemRepositories();
  // 1: tops（画像あり）, 2: bottoms, 3: outer（論理削除済み）, 4: ほかのユーザーの tops, 5: shoes
  for (const [userId, name, category] of [
    [1, '白シャツ', 'tops'],
    [1, 'デニム', 'bottoms'],
    [1, '捨てたコート', 'outer'],
    [2, 'ほかの人のシャツ', 'tops'],
    [1, 'スニーカー', 'shoes'],
  ] as [number, string, Category][]) {
    await repos.items.create(
      Item.create(
        userId,
        {
          name,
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
  repos.items.rows.find((row) => row.id === 3)!.deletedAt = NOW;
  await repos.itemImages.create([
    new ItemImage({ id: null, itemId: 1, storageKey: 'items/1/a.jpg', sortOrder: 0, createdAt: NOW }),
  ]);
  const storage = new MemoryImageStorage();
  storage.objects.set('items/1/a.jpg', { body: new Uint8Array(), contentType: 'image/jpeg' });
  const weather = new FakeWeatherProvider();
  // suffix を変えると、その後の署名付き URL が変わる（再送で URL を作り直したかを確かめるため）
  const imageUrlSigner = {
    suffix: '',
    sign(key: string, expiresInSeconds: number) {
      return Promise.resolve(`https://images.example.test/${key}?expires=${expiresInSeconds}${this.suffix}`);
    },
  };
  const { app } = testApp({ ...repos, imageStorage: storage, weather, imageUrlSigner, now: () => NOW });
  let keys = 0;
  const request = (method: string, path: string, body?: unknown, options: { user?: string; key?: string } = {}) =>
    app.request(`/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Test-User': options.user ?? '1',
        ...(method === 'POST' ? { 'Idempotency-Key': options.key ?? `key-${(keys += 1)}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const add = async (body: Record<string, unknown>) => {
    const res = await request('POST', '/wear-records/store', { region: 'tokyo', item_ids: [1, 2], ...body });
    expect(res.status).toBe(200);
    return (await res.json()) as WearRecordJson;
  };
  return { request, add, repos, storage, weather, imageUrlSigner };
}

describe('POST /api/wear-records/store', () => {
  it('着用情報・評価と、記録した時点のアイテム・着用日の気象の観測値を登録して返す', async () => {
    const { request, weather, imageUrlSigner } = await setup();
    const res = await request(
      'POST',
      '/wear-records/store',
      {
        worn_on: '2026-12-26',
        region: 'osaka',
        scene: 'work',
        item_ids: [2, 1],
        feeling: 'slightly_cold',
        satisfaction: 4,
        memo: '朝は寒かった',
      },
      { key: 'same-key' },
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as WearRecordJson;
    expect(json).toEqual({
      id: 1,
      worn_on: '2026-12-26',
      region: 'osaka',
      scene: 'work',
      items: [
        { item_id: 1, item_name: '白シャツ', item_category: 'tops', image_url: IMAGE, is_deleted: false },
        { item_id: 2, item_name: 'デニム', item_category: 'bottoms', image_url: null, is_deleted: false },
      ],
      weather: {
        weather_condition: 'rainy',
        high_celsius: 10,
        low_celsius: 4,
        precipitation_mm: 8.5,
        humidity_percent: 80,
        wind_speed_mps: 3,
        observed_at: '2026-12-26T09:00:00+09:00',
      },
      feeling: 'slightly_cold',
      satisfaction: 4,
      memo: '朝は寒かった',
      version: 0,
      created_at: '2026-12-27T08:00:00+09:00',
      updated_at: '2026-12-27T08:00:00+09:00',
    });
    expect(weather.calls).toEqual([{ kind: 'observe', region: 'osaka', date: '2026-12-26' }]);

    // 同じ冪等キーの再送は、登録し直さずに同じ着用履歴を返す
    imageUrlSigner.suffix = '&signed=again';
    const replayed = await request(
      'POST',
      '/wear-records/store',
      { worn_on: '2026-12-26', region: 'osaka', item_ids: [2, 1] },
      { key: 'same-key' },
    );
    expect(replayed.status).toBe(200);
    expect(replayed.headers.get('Idempotent-Replayed')).toBe('true');
    // 応答はいまの着用履歴で作り直し、代表画像の署名付き URL も作り直す
    const replayedJson = (await replayed.json()) as WearRecordJson;
    expect(replayedJson).toEqual({
      ...json,
      items: [{ ...json.items[0]!, image_url: `${IMAGE}&signed=again` }, json.items[1]],
    });
    expect(weather.calls).toHaveLength(1);
  });

  it('気象を取得できなくても登録する（観測値は null）。評価は省略できる', async () => {
    const { add, weather } = await setup();
    weather.failure = new Error('timeout');
    const json = await add({ worn_on: '2026-12-27' });
    expect(json.weather).toEqual({
      weather_condition: null,
      high_celsius: null,
      low_celsius: null,
      precipitation_mm: null,
      humidity_percent: null,
      wind_speed_mps: null,
      observed_at: null,
    });
    expect(json).toMatchObject({ scene: null, feeling: null, satisfaction: null, memo: null });
  });

  it.each([
    ['着用日が今日より後', { worn_on: '2026-12-28', item_ids: [1] }, 'date_out_of_range'],
    ['論理削除済みのアイテム', { worn_on: '2026-12-27', item_ids: [1, 3] }, 'invalid_item'],
    ['ほかのユーザーのアイテム', { worn_on: '2026-12-27', item_ids: [4] }, 'invalid_item'],
    ['存在しないアイテム', { worn_on: '2026-12-27', item_ids: [99] }, 'invalid_item'],
  ])('%s は 400', async (_, body, message) => {
    const { request, repos } = await setup();
    const res = await request('POST', '/wear-records/store', { region: 'tokyo', ...body });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message });
    expect(repos.wearRecords.rows).toHaveLength(0);
  });

  it('形式の誤り（アイテムなし・満足度の範囲外）は 400（validation_error）', async () => {
    const { request } = await setup();
    for (const body of [
      { worn_on: '2026-12-27', region: 'tokyo', item_ids: [] },
      { worn_on: '2026-12-27', region: 'tokyo', item_ids: [1], satisfaction: 6 },
    ]) {
      const res = await request('POST', '/wear-records/store', body);
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ message: 'validation_error' });
    }
  });
});

describe('GET /api/wear-records', () => {
  it('着用日の新しい順（同じ日は ID の順）に、カーソルで続きを読む', async () => {
    const { request, add } = await setup();
    for (const wornOn of ['2026-12-20', '2026-12-25', '2026-12-25', '2026-12-10']) await add({ worn_on: wornOn });
    const first = (await (await request('GET', '/wear-records?limit=3')).json()) as {
      items: WearRecordJson[];
      next_cursor: string | null;
    };
    expect(first.items.map((item) => item.id)).toEqual([3, 2, 1]);
    const second = (await (await request('GET', `/wear-records?limit=3&cursor=${first.next_cursor}`)).json()) as {
      items: WearRecordJson[];
      next_cursor: string | null;
    };
    expect(second.items.map((item) => item.id)).toEqual([4]);
    expect(second.next_cursor).toBeNull();

    const asc = (await (await request('GET', '/wear-records?sort_type=asc')).json()) as { items: WearRecordJson[] };
    expect(asc.items.map((item) => item.id)).toEqual([4, 1, 2, 3]);
  });

  it('着用日の範囲・着用シーン・着用したアイテムで絞り込む（ほかのユーザーの履歴は返さない）', async () => {
    const { request, add } = await setup();
    await add({ worn_on: '2026-12-01', scene: 'work', item_ids: [1] });
    await add({ worn_on: '2026-12-05', scene: 'holiday', item_ids: [2] });
    await add({ worn_on: '2026-12-09', scene: 'outing', item_ids: [1, 5] });
    const ids = async (query: string, user = '1') =>
      (
        (await (await request('GET', `/wear-records?${query}`, undefined, { user })).json()) as {
          items: WearRecordJson[];
        }
      ).items.map((item) => item.id);
    expect(await ids('worn_on_from=2026-12-02&worn_on_to=2026-12-09')).toEqual([3, 2]);
    expect(await ids('scenes=work&scenes=outing')).toEqual([3, 1]);
    expect(await ids('item_ids=1')).toEqual([3, 1]);
    expect(await ids('item_ids=5&item_ids=2')).toEqual([3, 2]);
    expect(await ids('', '2')).toEqual([]);
  });

  it('読めない・並び順の違うカーソルは 400', async () => {
    const { request, add } = await setup();
    await add({ worn_on: '2026-12-01' });
    await add({ worn_on: '2026-12-02' });
    const { next_cursor: cursor } = (await (await request('GET', '/wear-records?limit=1')).json()) as {
      next_cursor: string;
    };
    for (const query of ['cursor=broken', `cursor=${cursor}&sort_type=asc`]) {
      const res = await request('GET', `/wear-records?${query}`);
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ errors: [{ field: 'cursor' }] });
    }
  });
});

describe('GET /api/wear-records/calendar', () => {
  it('指定した月の着用履歴を、日ごとに日付の順でまとめる（着用履歴のある日だけ）', async () => {
    const { request, add } = await setup();
    await add({ worn_on: '2026-11-30' });
    await add({ worn_on: '2026-12-05', item_ids: [2] });
    await add({ worn_on: '2026-12-01', item_ids: [1] });
    await add({ worn_on: '2026-12-05', item_ids: [5] });
    const res = await request('GET', '/wear-records/calendar?month=2026-12');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: [
        {
          date: '2026-12-01',
          records: [
            {
              id: 3,
              items: [
                { item_id: 1, item_name: '白シャツ', item_category: 'tops', image_url: IMAGE, is_deleted: false },
              ],
            },
          ],
        },
        {
          date: '2026-12-05',
          records: [
            {
              id: 2,
              items: [
                { item_id: 2, item_name: 'デニム', item_category: 'bottoms', image_url: null, is_deleted: false },
              ],
            },
            {
              id: 4,
              items: [
                { item_id: 5, item_name: 'スニーカー', item_category: 'shoes', image_url: null, is_deleted: false },
              ],
            },
          ],
        },
      ],
    });
  });

  it('月の形式の誤りは 400', async () => {
    const { request } = await setup();
    for (const month of ['2026-13', '2026-1', '']) {
      expect((await request('GET', `/wear-records/calendar?month=${month}`)).status).toBe(400);
    }
  });
});

describe('GET /api/wear-records/{id}', () => {
  it('記録した時点のアイテム名のまま返し、論理削除したアイテムは is_deleted にする', async () => {
    const { request, add, repos } = await setup();
    const { id } = await add({ worn_on: '2026-12-27' });
    const item = repos.items.rows.find((row) => row.id === 1)!;
    item.name = '名前を変えたシャツ';
    item.deletedAt = NOW;
    const res = await request('GET', `/wear-records/${id}`);
    expect(res.status).toBe(200);
    expect(((await res.json()) as WearRecordJson).items[0]).toEqual({
      item_id: 1,
      item_name: '白シャツ',
      item_category: 'tops',
      image_url: IMAGE,
      is_deleted: true,
    });
  });

  it('無い・ほかのユーザーの着用履歴は 404', async () => {
    const { request, add } = await setup();
    const { id } = await add({ worn_on: '2026-12-27' });
    expect((await request('GET', `/wear-records/${id}`, undefined, { user: '2' })).status).toBe(404);
    expect((await request('GET', '/wear-records/999')).status).toBe(404);
  });
});

describe('PUT /api/wear-records/{id}/update', () => {
  it('着用日・活動地域を変えたら気象を取得し直す（シーン・アイテムだけなら取得しない）', async () => {
    const { request, add, weather } = await setup();
    const { id } = await add({ worn_on: '2026-12-27' });
    const update = (body: Record<string, unknown>) =>
      request('PUT', `/wear-records/${id}/update`, {
        worn_on: '2026-12-27',
        region: 'tokyo',
        item_ids: [1, 2],
        ...body,
      });

    expect((await update({ scene: 'holiday', item_ids: [1, 5], version: 0 })).status).toBe(200);
    expect(weather.calls).toHaveLength(1);
    expect(await (await update({ worn_on: '2026-12-20', version: 1 })).json()).toEqual({
      message: 'SUCCESS',
    });
    expect(weather.calls.at(-1)).toEqual({ kind: 'observe', region: 'tokyo', date: '2026-12-20' });
    await update({ worn_on: '2026-12-20', region: 'kyoto', version: 2 });
    expect(weather.calls).toHaveLength(3);

    const json = (await (await request('GET', `/wear-records/${id}`)).json()) as WearRecordJson &
      Record<string, unknown>;
    expect(json).toMatchObject({ worn_on: '2026-12-20', region: 'kyoto', version: 3 });
    expect(json.items.map((item) => item.item_id)).toEqual([1, 2]);
  });

  it('記録済みのアイテムは論理削除されていても残せる。新しく足すアイテムは保有中に限る', async () => {
    const { request, add, repos } = await setup();
    const { id } = await add({ worn_on: '2026-12-27', item_ids: [1, 2] });
    repos.items.rows.find((row) => row.id === 1)!.deletedAt = NOW;
    const kept = await request('PUT', `/wear-records/${id}/update`, {
      worn_on: '2026-12-27',
      region: 'tokyo',
      item_ids: [1, 5],
      version: 0,
    });
    expect(kept.status).toBe(200);
    const added = await request('PUT', `/wear-records/${id}/update`, {
      worn_on: '2026-12-27',
      region: 'tokyo',
      item_ids: [1, 3],
      version: 1,
    });
    expect(await added.json()).toEqual({ message: 'invalid_item' });
  });

  it('version の違いは 409、未来の着用日は 400、ほかのユーザーは 404', async () => {
    const { request, add } = await setup();
    const { id } = await add({ worn_on: '2026-12-27' });
    const body = { worn_on: '2026-12-27', region: 'tokyo', item_ids: [1], version: 5 };
    const conflict = await request('PUT', `/wear-records/${id}/update`, body);
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({ message: 'version_conflict' });
    const future = { ...body, worn_on: '2026-12-28', version: 0 };
    const outOfRange = await request('PUT', `/wear-records/${id}/update`, future);
    expect(outOfRange.status).toBe(400);
    expect(await outOfRange.json()).toEqual({ message: 'date_out_of_range' });
    expect((await request('PUT', `/wear-records/${id}/update`, { ...body, version: 0 }, { user: '2' })).status).toBe(
      404,
    );
    // ほかのユーザーの着用履歴は、入力の誤り（未来の着用日）があっても 404
    expect((await request('PUT', `/wear-records/${id}/update`, future, { user: '2' })).status).toBe(404);
  });
});

describe('PUT /api/wear-records/{id}/evaluation/update', () => {
  it('体感・満足度・メモを保存する（version の違いは 409）', async () => {
    const { request, add } = await setup();
    const { id } = await add({ worn_on: '2026-12-27' });
    const res = await request('PUT', `/wear-records/${id}/evaluation/update`, {
      feeling: 'hot',
      satisfaction: 5,
      memo: '日中は暑かった\n上着はいらなかった',
      version: 0,
    });
    expect(await res.json()).toEqual({ message: 'SUCCESS' });
    expect(await (await request('GET', `/wear-records/${id}`)).json()).toMatchObject({
      feeling: 'hot',
      satisfaction: 5,
      memo: '日中は暑かった\n上着はいらなかった',
      version: 1,
    });
    const conflict = await request('PUT', `/wear-records/${id}/evaluation/update`, { feeling: null, version: 0 });
    expect(conflict.status).toBe(409);
  });
});

describe('DELETE /api/wear-records/{id}/delete', () => {
  it('物理削除し、アイテムからも着用履歴からも参照されなくなった画像だけを消す', async () => {
    const { request, add, repos, storage } = await setup();
    const first = await add({ worn_on: '2026-12-26', item_ids: [1] });
    const second = await add({ worn_on: '2026-12-27', item_ids: [1] });
    // アイテムから画像を外した（着用履歴から参照されているため、保存先には残っている）
    repos.itemImages.rows.splice(0);

    expect(await (await request('DELETE', `/wear-records/${first.id}/delete`, { version: 0 })).json()).toEqual({
      message: 'SUCCESS',
    });
    expect(storage.objects.has('items/1/a.jpg')).toBe(true);
    await request('DELETE', `/wear-records/${second.id}/delete`, { version: 0 });
    expect(storage.objects.has('items/1/a.jpg')).toBe(false);
    expect(repos.wearRecords.rows).toHaveLength(0);
    expect(repos.wearRecordItems.rows).toHaveLength(0);
  });

  it('アイテムが使っている画像は消さない。version の違いは 409、無い着用履歴は 404', async () => {
    const { request, add, storage } = await setup();
    const { id } = await add({ worn_on: '2026-12-27', item_ids: [1] });
    expect((await request('DELETE', `/wear-records/${id}/delete`, { version: 3 })).status).toBe(409);
    expect((await request('DELETE', `/wear-records/${id}/delete`, { version: 0 }, { user: '2' })).status).toBe(404);
    expect((await request('DELETE', `/wear-records/${id}/delete`, { version: 0 })).status).toBe(200);
    expect(storage.objects.has('items/1/a.jpg')).toBe(true);
    expect((await request('DELETE', `/wear-records/${id}/delete`, { version: 0 })).status).toBe(404);
  });
});
