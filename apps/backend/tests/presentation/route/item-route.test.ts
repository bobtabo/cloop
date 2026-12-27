/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { MemoryImageStorage } from '../../helpers/fakes';
import { testApp } from '../../helpers/test-helpers';
import { memoryItemRepositories, tinyJpeg } from '../../helpers/item-fakes';

const uploadKey = (n: number, user = 1) => `uploads/${user}/0f8e3c2a-1b2c-4d3e-8f90-${String(n).padStart(12, '0')}.jpg`;

function setup() {
  const storage = new MemoryImageStorage();
  const repositories = memoryItemRepositories();
  const now = new Date('2026-12-26T10:00:00+09:00');
  const { app } = testApp({ imageStorage: storage, ...repositories, now: () => now });
  const upload = async (...ns: number[]) => {
    for (const n of ns) await storage.write(uploadKey(n), tinyJpeg, 'image/jpeg');
  };
  return { app, storage, ...repositories, upload };
}

const request = (method: string, body?: unknown, headers: Record<string, string> = {}) => ({
  method,
  headers: { 'Content-Type': 'application/json', 'X-Test-User': '1', ...headers },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

const store = (items: unknown[], key = 'idem-1') => request('POST', { items }, { 'Idempotency-Key': key });

type ItemJson = { id: number; images: { id: number; url: string }[]; version: number } & Record<string, unknown>;

describe('POST /api/items/store', () => {
  it('複数のアイテムを登録し、画像を保存領域に移して、詳細と同じ形で返す', async () => {
    const { app, storage, upload } = setup();
    await upload(1, 2, 3);
    const response = await app.request(
      '/api/items/store',
      store([
        { name: 'ブルーのニット', category: 'tops', color: 'blue', image_keys: [uploadKey(1), uploadKey(2)] },
        { name: 'デニム', category: 'bottoms', purchase_date: '2026-12-26', image_keys: [uploadKey(3)] },
      ]),
    );
    expect(response.status).toBe(200);
    const { data } = (await response.json()) as { data: ItemJson[] };
    expect(data).toHaveLength(2);
    expect(data[0]).toMatchObject({
      id: 1,
      name: 'ブルーのニット',
      category: 'tops',
      color: 'blue',
      pattern: null,
      is_favorite: false,
      product: null,
      last_worn_on: null,
      wear_count: 0,
      version: 0,
      created_at: '2026-12-26T10:00:00+09:00',
    });
    expect(data[0]!.images).toHaveLength(2);
    expect(data[0]!.images[0]!.url).toMatch(/^https:\/\/images\.example\.test\/items\/1\/.+\.jpg\?expires=3600$/);
    expect([...storage.objects.keys()].filter((key) => key.startsWith('items/1/'))).toHaveLength(3);
  });

  it('購入日が未来・同じ画像を 2 つのアイテムに使う・無い画像は、全件を登録しない', async () => {
    const { app, upload, items, storage } = setup();
    await upload(1);
    const future = await app.request(
      '/api/items/store',
      store([{ name: 'a', category: 'tops', purchase_date: '2026-12-27', image_keys: [uploadKey(1)] }]),
    );
    expect(future.status).toBe(400);
    expect(await future.json()).toEqual({
      message: 'validation_error',
      errors: [{ field: 'items[0].purchase_date', code: 'out_of_range' }],
    });

    const shared = await app.request(
      '/api/items/store',
      store(
        [
          { name: 'a', category: 'tops', image_keys: [uploadKey(1)] },
          { name: 'b', category: 'tops', image_keys: [uploadKey(1)] },
        ],
        'idem-2',
      ),
    );
    expect(shared.status).toBe(400);

    const missing = await app.request(
      '/api/items/store',
      store(
        [
          { name: 'a', category: 'tops', image_keys: [uploadKey(1)] },
          { name: 'b', category: 'tops', image_keys: [uploadKey(9)] },
        ],
        'idem-3',
      ),
    );
    expect(missing.status).toBe(400);
    expect(await missing.json()).toEqual({ message: 'image_not_found' });
    expect(items.rows).toHaveLength(0);
    // 先に移した画像も消す
    expect([...storage.objects.keys()].some((key) => key.startsWith('items/'))).toBe(false);
  });

  it('同じアイテムの途中の画像が無ければ、それまでに移した画像も消す（登録・編集）', async () => {
    const { app, upload, items, storage } = setup();
    await upload(1, 2, 3);
    const response = await app.request(
      '/api/items/store',
      store([{ name: 'a', category: 'tops', image_keys: [uploadKey(1), uploadKey(9)] }]),
    );
    expect(response.status).toBe(400);
    expect(items.rows).toHaveLength(0);
    expect([...storage.objects.keys()].some((key) => key.startsWith('items/'))).toBe(false);

    await app.request(
      '/api/items/store',
      store([{ name: 'a', category: 'tops', image_keys: [uploadKey(1)] }], 'idem-2'),
    );
    const before = [...storage.objects.keys()].filter((key) => key.startsWith('items/'));
    const update = await app.request(
      '/api/items/1/update',
      request('PUT', {
        name: 'a',
        category: 'tops',
        images: [{ image_key: uploadKey(2) }, { image_key: uploadKey(8) }],
        version: 0,
      }),
    );
    expect(update.status).toBe(400);
    expect([...storage.objects.keys()].filter((key) => key.startsWith('items/'))).toEqual(before);
  });

  it('署名付き URL を作れなければ、登録を取り消して画像も消す（再送で二重に登録しない）', async () => {
    const storage = new MemoryImageStorage();
    const { app } = testApp({
      imageStorage: storage,
      ...memoryItemRepositories(),
      imageUrlSigner: { sign: () => Promise.reject(new Error('signing failed')) },
    });
    await storage.write(uploadKey(1), tinyJpeg, 'image/jpeg');
    const response = await app.request(
      '/api/items/store',
      store([{ name: 'a', category: 'tops', image_keys: [uploadKey(1)] }]),
    );
    expect(response.status).toBe(500);
    expect([...storage.objects.keys()].some((key) => key.startsWith('items/'))).toBe(false);
  });

  it('冪等キーが要り、同じキーには最初の結果を返す', async () => {
    const { app, upload, items } = setup();
    await upload(1);
    const body = [{ name: 'a', category: 'tops', image_keys: [uploadKey(1)] }];
    expect((await app.request('/api/items/store', request('POST', { items: body }))).status).toBe(400);
    const first = await app.request('/api/items/store', store(body));
    const again = await app.request('/api/items/store', store(body));
    expect(again.headers.get('Idempotent-Replayed')).toBe('true');
    expect(await again.json()).toEqual(await first.json());
    expect(items.rows).toHaveLength(1);

    // 再送の応答は、保持した URL ではなく、登録したアイテムを読み直して作る（署名付き URL の期限切れを避ける）
    items.rows[0]!.name = '編集後';
    const later = (await (await app.request('/api/items/store', store(body))).json()) as { data: ItemJson[] };
    expect(later.data[0]).toMatchObject({ id: 1, name: '編集後' });
    expect(items.rows).toHaveLength(1);
  });
});

describe('GET /api/items', () => {
  const seed = async () => {
    const context = setup();
    await context.upload(1, 2, 3, 4);
    await context.app.request(
      '/api/items/store',
      store([
        { name: 'ブルーのニット', category: 'tops', brand: 'UNIQLO', image_keys: [uploadKey(1)] },
        { name: 'デニム', category: 'bottoms', memo: '裾上げ 100%済み', image_keys: [uploadKey(2)] },
        { name: 'コート', category: 'outer', image_keys: [uploadKey(3)] },
        { name: 'スニーカー', category: 'shoes', material: 'ニット', image_keys: [uploadKey(4)] },
      ]),
    );
    return context;
  };
  const names = async (response: Response) =>
    ((await response.json()) as { items: { name: string }[] }).items.map((item) => item.name);

  it('カーソルで続きを読み、論理削除済みは含めない', async () => {
    const { app } = await seed();
    await app.request('/api/items/3/delete', request('DELETE', { version: 0 }));
    const first = await app.request('/api/items?limit=2', request('GET'));
    const page1 = (await first.json()) as { items: { id: number; image_url: string }[]; next_cursor: string };
    expect(page1.items.map((item) => item.id)).toEqual([4, 2]);
    expect(page1.items[0]!.image_url).toContain('items/1/');
    const second = await app.request(`/api/items?limit=2&cursor=${page1.next_cursor}`, request('GET'));
    expect(await second.json()).toMatchObject({ items: [{ id: 1 }], next_cursor: null });
  });

  it('キーワード（名前・ブランド・素材・メモの部分一致）・カテゴリー・お気に入りで絞り込む', async () => {
    const { app } = await seed();
    expect(await names(await app.request('/api/items?keyword=ニット&sort=name&sort_type=asc', request('GET')))).toEqual(
      ['スニーカー', 'ブルーのニット'],
    );
    expect(await names(await app.request('/api/items?keyword=uniqlo', request('GET')))).toEqual(['ブルーのニット']);
    expect(await names(await app.request(`/api/items?keyword=${encodeURIComponent('100%')}`, request('GET')))).toEqual([
      'デニム',
    ]);
    expect(
      await names(
        await app.request('/api/items?categories=tops&categories=outer&sort=name&sort_type=asc', request('GET')),
      ),
    ).toEqual(['コート', 'ブルーのニット']);
    await app.request('/api/items/2/favorite', request('PATCH', { is_favorite: true }));
    expect(await names(await app.request('/api/items?is_favorite=true', request('GET')))).toEqual(['デニム']);
  });

  it('並び替えの条件が違うカーソル・壊れたカーソルは 400、ほかのユーザーのアイテムは見えない', async () => {
    const { app } = await seed();
    const page = (await (await app.request('/api/items?limit=1', request('GET'))).json()) as { next_cursor: string };
    const mismatch = await app.request(`/api/items?sort=name&cursor=${page.next_cursor}`, request('GET'));
    expect(mismatch.status).toBe(400);
    expect((await app.request('/api/items?cursor=broken', request('GET'))).status).toBe(400);
    const other = await app.request('/api/items', request('GET', undefined, { 'X-Test-User': '2' }));
    expect(await other.json()).toEqual({ items: [], next_cursor: null });
  });
});

describe('アイテムの詳細・編集・お気に入り・削除', () => {
  const seedOne = async () => {
    const context = setup();
    await context.upload(1, 2, 3);
    const response = await context.app.request(
      '/api/items/store',
      store([{ name: 'ニット', category: 'tops', image_keys: [uploadKey(1), uploadKey(2)] }]),
    );
    const item = ((await response.json()) as { data: ItemJson[] }).data[0]!;
    return { ...context, item };
  };

  it('画像の並び替え・追加・削除をし、着用履歴から参照されていない画像のファイルを消す', async () => {
    const { app, item, storage, itemImages, wearRecordItems } = await seedOne();
    const [first, second] = item.images;
    const [firstKey, secondKey] = itemImages.keysOf(item.id);
    wearRecordItems.referencedKeys.add(secondKey!);

    // 1 枚目を消し、新しい画像を先頭に、2 枚目をその後ろに
    const response = await app.request(
      `/api/items/${item.id}/update`,
      request('PUT', {
        name: 'グレーのニット',
        category: 'tops',
        color: 'gray',
        images: [{ image_key: uploadKey(3) }, { image_id: second!.id }],
        version: 0,
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: 'SUCCESS' });

    const detail = (await (await app.request(`/api/items/${item.id}`, request('GET'))).json()) as ItemJson;
    expect(detail).toMatchObject({ name: 'グレーのニット', color: 'gray', version: 1 });
    expect(detail.images.map((image) => image.id)).toEqual([expect.any(Number), second!.id]);
    expect(detail.images[0]!.id).not.toBe(first!.id);
    expect(storage.objects.has(firstKey!)).toBe(false);
    // 着用履歴から参照されている画像は、アイテムから外してもファイルを残す
    await app.request(
      `/api/items/${item.id}/update`,
      request('PUT', { name: 'n', category: 'tops', images: [{ image_id: detail.images[0]!.id }], version: 1 }),
    );
    expect(storage.objects.has(secondKey!)).toBe(true);
  });

  it('version の違いは 409、ほかのアイテムの画像の ID は 400、ほかのユーザーのアイテムは 404', async () => {
    const { app, item } = await seedOne();
    const body = { name: 'n', category: 'tops', images: [{ image_id: item.images[0]!.id }], version: 5 };
    const conflict = await app.request(`/api/items/${item.id}/update`, request('PUT', body));
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({ message: 'version_conflict' });

    const foreignImage = await app.request(
      `/api/items/${item.id}/update`,
      request('PUT', { ...body, images: [{ image_id: 999 }], version: 0 }),
    );
    expect(foreignImage.status).toBe(400);
    expect(await foreignImage.json()).toEqual({ message: 'image_not_found' });

    const duplicated = await app.request(
      `/api/items/${item.id}/update`,
      request('PUT', { ...body, images: [{ image_id: 1 }, { image_id: 1 }], version: 0 }),
    );
    expect(duplicated.status).toBe(400);

    const other = { 'X-Test-User': '2' };
    expect((await app.request(`/api/items/${item.id}`, request('GET', undefined, other))).status).toBe(404);
    expect(
      (await app.request(`/api/items/${item.id}/favorite`, request('PATCH', { is_favorite: true }, other))).status,
    ).toBe(404);
    expect((await app.request(`/api/items/${item.id}/delete`, request('DELETE', { version: 0 }, other))).status).toBe(
      404,
    );
  });

  it('お気に入りは version を変えず、削除は論理削除で詳細が 404 になる', async () => {
    const { app, item } = await seedOne();
    expect((await app.request(`/api/items/${item.id}/favorite`, request('PATCH', { is_favorite: true }))).status).toBe(
      200,
    );
    expect((await app.request(`/api/items/${item.id}/favorite`, request('PATCH', { is_favorite: true }))).status).toBe(
      200,
    );
    const detail = (await (await app.request(`/api/items/${item.id}`, request('GET'))).json()) as ItemJson;
    expect(detail).toMatchObject({ is_favorite: true, version: 0 });

    expect((await app.request(`/api/items/${item.id}/delete`, request('DELETE', { version: 1 }))).status).toBe(409);
    expect((await app.request(`/api/items/${item.id}/delete`, request('DELETE', { version: 0 }))).status).toBe(200);
    expect((await app.request(`/api/items/${item.id}`, request('GET'))).status).toBe(404);
  });
});
