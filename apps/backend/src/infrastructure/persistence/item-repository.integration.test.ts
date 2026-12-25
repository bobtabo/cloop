import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { ConflictError, NotFoundError } from '../../domain/error';
import type { ItemAttributes, ItemQuery } from '../../domain/item';
import { connectTestDatabase, truncateAll } from '../../test/integration/helpers';
import { itemImages, itemProducts, users, wearRecordItems, wearRecords } from '../model/schema';
import { DrizzleTransactionRunner } from './database';
import { DrizzleItemRepository } from './item-repository';

const database = connectTestDatabase();
const { db } = database;
const transactions = new DrizzleTransactionRunner(db);
const repository = new DrizzleItemRepository(transactions);

afterAll(() => database.close());
beforeEach(async () => {
  await truncateAll(database.pool);
  await db.insert(users).values([{ id: 1 }, { id: 2 }]);
});

const attributes = (overrides: Partial<ItemAttributes> = {}): ItemAttributes => ({
  name: 'ニット',
  category: 'tops',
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
  ...overrides,
});
const now = new Date('2026-12-26T10:00:00+09:00');
const key = (n: number) => `items/1/00000000-0000-4000-8000-${String(n).padStart(12, '0')}.jpg`;
const query = (overrides: Partial<ItemQuery> = {}): ItemQuery => ({
  keyword: null,
  categories: [],
  favoritesOnly: false,
  sort: 'created_at',
  sortType: 'desc',
  limit: 10,
  after: null,
  ...overrides,
});

/** 着用履歴を入れる（着用の集計の確認用）。 */
async function wear(itemId: number, wornOn: string, imageKey: string | null = null) {
  const [record] = await db.insert(wearRecords).values({ userId: 1, wornOn, region: 'tokyo' });
  await db.insert(wearRecordItems).values({
    wearRecordId: record.insertId,
    itemId,
    userId: 1,
    itemName: 'n',
    itemCategory: 'tops',
    itemImageKey: imageKey,
  });
}

/** すべてのページをカーソルでたどる。 */
async function allPages(base: ItemQuery, limit = 2) {
  const ids: number[] = [];
  let after: ItemQuery['after'] = null;
  for (;;) {
    const rows = await repository.list(1, { ...base, limit, after });
    const page = rows.slice(0, limit);
    ids.push(...page.map((row) => row.id));
    if (rows.length <= limit) return ids;
    const last = page.at(-1)!;
    after = { sort: base.sort, sortType: base.sortType, value: last.sortValue, id: last.id };
  }
}

describe('アイテムのリポジトリ', () => {
  it('登録した属性・画像（並び順）・商品情報・着用の集計を読む', async () => {
    const [id] = await transactions.run(() =>
      repository.create(
        1,
        [
          {
            ...attributes({ color: 'blue', purchaseDate: '2026-12-01', purchasePrice: 3990, memo: '1行目\n2行目' }),
            imageKeys: [key(1), key(2)],
          },
        ],
        now,
      ),
    );
    await db.insert(itemProducts).values({
      itemId: id!,
      service: 'rakuten',
      externalId: 'shop:1',
      productName: '商品',
      url: 'https://item.example.test/1',
      fetchedAt: now,
    });
    await wear(id!, '2026-12-10');
    await wear(id!, '2026-12-20');

    const item = await repository.findById(1, id!);
    expect(item).toMatchObject({
      name: 'ニット',
      color: 'blue',
      purchaseDate: '2026-12-01',
      purchasePrice: 3990,
      memo: '1行目\n2行目',
      isFavorite: false,
      product: { service: 'rakuten', productName: '商品', price: null, fetchedAt: now },
      lastWornOn: '2026-12-20',
      wearCount: 2,
      version: 0,
      createdAt: now,
    });
    expect(item!.images.map((image) => image.storageKey)).toEqual([key(1), key(2)]);
    expect(await repository.findById(2, id!)).toBeNull();
  });

  it('キーセット方式で、並び替えの値が同じ行も漏れなく・重ならずに読む', async () => {
    const ids = await transactions.run(() =>
      repository.create(
        1,
        ['b', 'a', 'c', 'a', 'b'].map((name, i) => ({ ...attributes({ name }), imageKeys: [key(i + 1)] })),
        now,
      ),
    );
    await wear(ids[0]!, '2026-12-01');
    await wear(ids[2]!, '2026-12-05');

    expect(await allPages(query())).toEqual([5, 4, 3, 2, 1]);
    expect(await allPages(query({ sort: 'name', sortType: 'asc' }))).toEqual([2, 4, 1, 5, 3]);
    expect(await allPages(query({ sort: 'name', sortType: 'desc' }))).toEqual([3, 5, 1, 4, 2]);
    // 未着用は、昇順で先・降順で後
    expect(await allPages(query({ sort: 'last_worn_on', sortType: 'desc' }))).toEqual([3, 1, 5, 4, 2]);
    expect(await allPages(query({ sort: 'last_worn_on', sortType: 'asc' }))).toEqual([2, 4, 5, 1, 3]);

    const [first] = await repository.list(1, query({ limit: 1 }));
    expect(first).toMatchObject({ id: 5, imageKey: key(5), sortValue: '2026-12-26 10:00:00' });
  });

  it('キーワードは名前・ブランド・素材・メモの部分一致で、% と _ はそのままの文字として探す', async () => {
    await transactions.run(() =>
      repository.create(
        1,
        [
          { ...attributes({ name: 'ブルーのニット' }), imageKeys: [key(1)] },
          { ...attributes({ name: 'デニム', brand: 'ACME_JEANS' }), imageKeys: [key(2)] },
          { ...attributes({ name: 'シャツ', memo: '綿 100%' }), imageKeys: [key(3)] },
          { ...attributes({ name: 'コート', material: 'ウール', category: 'outer' }), imageKeys: [key(4)] },
          { ...attributes({ name: '100円の靴下', category: 'accessories' }), imageKeys: [key(5)] },
        ],
        now,
      ),
    );
    const names = async (q: Partial<ItemQuery>) =>
      (await repository.list(1, query({ sort: 'name', sortType: 'asc', ...q }))).map((row) => row.name);
    expect(await names({ keyword: 'ニット' })).toEqual(['ブルーのニット']);
    expect(await names({ keyword: 'acme_' })).toEqual(['デニム']);
    expect(await names({ keyword: '_' })).toEqual(['デニム']);
    expect(await names({ keyword: '100%' })).toEqual(['シャツ']);
    expect(await names({ keyword: 'ウール' })).toEqual(['コート']);
    expect(await names({ categories: ['outer', 'accessories'] })).toEqual(['100円の靴下', 'コート']);
  });

  it('画像の並び替え・追加・削除をし、消した画像のキーを返す（楽観排他ロック）', async () => {
    const [id] = await transactions.run(() =>
      repository.create(1, [{ ...attributes(), imageKeys: [key(1), key(2), key(3)] }], now),
    );
    const before = await repository.findById(1, id!);
    const [i1, i2, i3] = before!.images;

    const result = await transactions.run(() =>
      repository.update(
        1,
        id!,
        {
          attributes: attributes({ name: '新しい名前' }),
          images: [
            { kind: 'existing', id: i3!.id },
            { kind: 'new', storageKey: key(9) },
            { kind: 'existing', id: i1!.id },
          ],
          version: 0,
        },
        now,
      ),
    );
    expect(result.removedKeys).toEqual([i2!.storageKey]);
    const after = await repository.findById(1, id!);
    expect(after).toMatchObject({ name: '新しい名前', version: 1 });
    expect(after!.images.map((image) => image.storageKey)).toEqual([key(3), key(9), key(1)]);
    const orders = await db.select({ order: itemImages.sortOrder }).from(itemImages).where(eq(itemImages.itemId, id!));
    expect(orders.map((row) => row.order).sort()).toEqual([0, 1, 2]);

    await expect(
      transactions.run(() =>
        repository.update(
          1,
          id!,
          { attributes: attributes(), images: [{ kind: 'existing', id: i1!.id }], version: 0 },
          now,
        ),
      ),
    ).rejects.toBeInstanceOf(ConflictError);
    // ほかのアイテムの画像の ID は、属性の更新も含めて取り消す
    await expect(
      transactions.run(() =>
        repository.update(
          1,
          id!,
          { attributes: attributes({ name: 'x' }), images: [{ kind: 'existing', id: 999 }], version: 1 },
          now,
        ),
      ),
    ).rejects.toMatchObject({ code: 'image_not_found' });
    expect(await repository.findById(1, id!)).toMatchObject({ name: '新しい名前', version: 1 });
    await expect(
      transactions.run(() =>
        repository.update(
          2,
          id!,
          { attributes: attributes(), images: [{ kind: 'existing', id: i1!.id }], version: 1 },
          now,
        ),
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('お気に入りは version を変えず、論理削除後は見つからない。着用履歴から参照される画像のキーを返す', async () => {
    const [id] = await transactions.run(() =>
      repository.create(1, [{ ...attributes(), imageKeys: [key(1), key(2)] }], now),
    );
    expect(await repository.setFavorite(1, id!, true)).toBe(true);
    expect(await repository.setFavorite(1, id!, true)).toBe(true);
    expect(await repository.setFavorite(2, id!, true)).toBe(false);
    expect(await repository.findById(1, id!)).toMatchObject({ isFavorite: true, version: 0 });
    expect(await repository.list(1, query({ favoritesOnly: true }))).toHaveLength(1);

    await wear(id!, '2026-12-01', key(2));
    expect([...(await repository.findKeysReferencedByWearRecords(1, [key(1), key(2)]))]).toEqual([key(2)]);
    expect((await repository.findKeysReferencedByWearRecords(2, [key(2)])).size).toBe(0);

    await expect(repository.softDelete(1, id!, 5, now)).rejects.toBeInstanceOf(ConflictError);
    await repository.softDelete(1, id!, 0, now);
    expect(await repository.findById(1, id!)).toBeNull();
    expect(await repository.list(1, query())).toHaveLength(0);
    expect(await repository.setFavorite(1, id!, false)).toBe(false);
    await expect(repository.softDelete(1, id!, 1, now)).rejects.toBeInstanceOf(NotFoundError);
  });
});
